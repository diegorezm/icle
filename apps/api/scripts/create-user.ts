import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { hashPassword } from "better-auth/crypto";
import { uid } from "@icle/domain";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseArgs(argv: string[]) {
  const args: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]!;
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

function sqlVal(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function wranglerBaseArgs(envName: string): string[] {
  if (envName === "local") return ["d1", "execute", "DB", "--local"];
  return ["d1", "execute", "DB", "--remote", "--env", envName];
}

function queryJson<T>(envName: string, command: string): T[] {
  const res = spawnSync("wrangler", [...wranglerBaseArgs(envName), "--json", "--command", command], {
    encoding: "utf8",
  });
  if (res.status !== 0) {
    console.error(res.stderr || res.stdout);
    process.exit(res.status ?? 1);
  }
  const parsed = JSON.parse(res.stdout) as { results?: T[] }[];
  return parsed[0]?.results ?? [];
}

function execSqlFile(envName: string, statements: string[]) {
  const dir = mkdtempSync(join(tmpdir(), "icle-user-"));
  const sqlFile = join(dir, "user.sql");
  try {
    writeFileSync(sqlFile, statements.join("\n") + "\n", "utf8");
    const res = spawnSync("wrangler", [...wranglerBaseArgs(envName), "--file", sqlFile], {
      stdio: "inherit",
    });
    if (res.status !== 0) process.exit(res.status ?? 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function usage(): never {
  console.error(
    [
      "Uso:",
      "  bun run --cwd apps/api user:create -- --env production --email nome@exemplo.com --name \"Nome\" [--password \"senha-com-8+\"] [--reset-password]",
      "",
      "Ambientes aceitos: local | preview | production (padrão: local).",
      "Se --password for omitida, uma senha aleatória segura é gerada e exibida uma única vez.",
    ].join("\n"),
  );
  process.exit(1);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const envName = String(args.env ?? "local");
  if (!["local", "preview", "production"].includes(envName)) {
    console.error(`Ambiente inválido: ${envName}`);
    usage();
  }
  const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";
  const name = typeof args.name === "string" ? args.name.trim() : "";
  const resetPassword = Boolean(args["reset-password"]);
  const providedPassword = typeof args.password === "string" ? args.password : "";

  if (!email || !EMAIL_RE.test(email)) {
    console.error("Informe um --email válido.");
    usage();
  }
  if (!resetPassword && !name) {
    console.error("Informe --name para criar uma conta nova.");
    usage();
  }
  if (providedPassword && providedPassword.length < 8) {
    console.error("A senha precisa ter pelo menos 8 caracteres.");
    process.exit(1);
  }

  const password = providedPassword || randomBytes(12).toString("base64url");
  const passwordHash = await hashPassword(password);
  const nowMs = Date.now();

  const existing = queryJson<{ id: string; name: string }>(
    envName,
    `SELECT id, name FROM user WHERE email = ${sqlVal(email)} LIMIT 1;`,
  );

  if (existing.length > 0) {
    if (!resetPassword) {
      console.error(
        `Já existe uma conta para ${email} (${existing[0]!.name}) em ${envName}. Use --reset-password se quiser trocar a senha.`,
      );
      process.exit(1);
    }
    const userId = existing[0]!.id;
    const credRows = queryJson<{ id: string }>(
      envName,
      `SELECT id FROM account WHERE user_id = ${sqlVal(userId)} AND provider_id = 'credential' LIMIT 1;`,
    );
    const statements =
      credRows.length > 0
        ? [
            `UPDATE account SET password = ${sqlVal(passwordHash)}, updated_at = ${nowMs} WHERE user_id = ${sqlVal(userId)} AND provider_id = 'credential';`,
          ]
        : [
            `INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at) VALUES (${[
              uid(),
              userId,
              "credential",
              userId,
              passwordHash,
              nowMs,
              nowMs,
            ]
              .map(sqlVal)
              .join(", ")});`,
          ];
    // Revoga todas as sessões ativas ao redefinir a senha.
    statements.push(`DELETE FROM session WHERE user_id = ${sqlVal(userId)};`);
    execSqlFile(envName, statements);
    console.log("");
    console.log(`Senha atualizada e sessões anteriores encerradas em ${envName}!`);
    console.log(`  E-mail : ${email}`);
    console.log(`  Senha  : ${password}`);
    return;
  }

  const userId = uid();
  const accountId = uid();
  execSqlFile(envName, [
    `INSERT INTO user (id, name, email, email_verified, image, created_at, updated_at) VALUES (${[
      userId,
      name,
      email,
      true,
      null,
      nowMs,
      nowMs,
    ]
      .map(sqlVal)
      .join(", ")});`,
    `INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at) VALUES (${[
      accountId,
      userId,
      "credential",
      userId,
      passwordHash,
      nowMs,
      nowMs,
    ]
      .map(sqlVal)
      .join(", ")});`,
  ]);

  console.log("");
  console.log(`Conta criada em ${envName}!`);
  console.log(`  Nome   : ${name}`);
  console.log(`  E-mail : ${email}`);
  console.log(`  Senha  : ${password}`);
  console.log("  Dica   : A pessoa pode trocar a senha depois em /conta.");
}

await main();
