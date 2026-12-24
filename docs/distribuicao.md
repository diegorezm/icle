# Icle — Base de Distribuição Orgânica

> Status: **pré-lançamento** (planejado para depois do Ano Novo).
> Destino atual: lista de espera em `https://icle.morzen.com.br`.
> Regra de ouro: **1 ideia → 3 a 5 ganchos → testar → repetir o que passar de 2× a mediana**.

## Loop Principal
1. **3 a 5 ganchos por peça:** os primeiros 3 segundos do vídeo (ou primeiro slide do carrossel) decidem o alcance.
2. **Testar antes de fixar:** no Instagram, subir variações como *Reel de teste* (vai só para quem não segue); levar o vencedor para o perfil + TikTok, YouTube Shorts e LinkedIn.
3. **Medir o que furou a bolha:** rodar o script de outliers no CSV de métricas (em `studio/engines/metrics/outliers.py`) e focar no que passar de **`2×` a mediana dos últimos 20 posts**.
4. **Repetir o vencedor:** criar variações do mesmo gancho antes de partir para outro tema. Pago só depois que o orgânico validar.

## Vantagem Visual (usar nos primeiros 2 segundos)
O visual do Icle já para o scroll sozinho:
- Axolote em pixel art Bayer 4×4 + cronômetro integrado ao céu no **Modo Jogo** (`/estudar`).
- 4 temas (`bosque`, `amanhecer`, `corujao`, `outono`) e 4 terrenos (`floresta`, `luar`, `ruinas`, `castelo`).
- Sempre que possível, mostrar o app rodando na tela/celular de verdade em vez de slide genérico.

## Links com UTM por rede
- Instagram: `https://icle.morzen.com.br/?utm_source=ig`
- TikTok: `https://icle.morzen.com.br/?utm_source=tt`
- YouTube Shorts: `https://icle.morzen.com.br/?utm_source=yt`
- LinkedIn: `https://icle.morzen.com.br/?utm_source=li`

## Pilares de Conteúdo
1. **Estudo cíclico sem culpa:** cronograma rígido quebra na terça; ciclo retoma de onde parou sem atrasar a vida inteira.
2. **Modo jogo na tela cheia:** clipe curto do axolote caminhando + cronômetro + recompensa de XP ao finalizar a sessão.
3. **Build in public:** bastidores de expandir o app de concursos para estudos gerais (ENEM, faculdade, certificações, código, idiomas).

## Ganchos Iniciais (rascunho)
- *"Se você atrasa 1 dia e já abandona o cronograma inteiro, olha isso"*
- *"Transformei meu app de estudos num RPG em pixel art porque eu odiava planilha"*
- *"Por que revisão 1/7/30 dias funciona melhor do que reler resumo"*
- *"Como funciona estudar por ciclo (e nunca mais ter 'matéria atrasada')"*

## Métricas & Outliers
Usar um CSV com as colunas:

```csv
perfil,data,visualizacoes,rede,formato,gancho,link
```

Para listar o que passou de `2×` a mediana dos últimos 20 posts de cada perfil:

```bash
python3 /home/diego/projects/studio/engines/metrics/outliers.py caminho/para/posts.csv
```

## Checklist Pré-Lançamento
- [ ] Conferir se os parâmetros `utm_source` estão chegando/sendo registrados ou usar links curtos por rede
- [ ] Listar 10–15 perfis de referência (estudo, produtividade, dev indie, apps com visual marcante)
- [ ] Criar planilha/CSV com o cabeçalho acima
- [ ] Aquecimento humano das contas novas (3–5 dias antes do 1º post: 15–20 min/dia curtindo/salvando perfis do nicho)
- [ ] Gravar 3 clipes curtos do Modo Jogo (temas `bosque`, `corujao` e `amanhecer`) para testar ganchos
