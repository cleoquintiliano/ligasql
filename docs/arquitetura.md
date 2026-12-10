# Arquitetura técnica

A Liga SQL é uma aplicação web estática: HTML, CSS e JavaScript, sem servidor, sem framework e sem etapa de compilação. Tudo roda no navegador do estudante.

## Componentes

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura da tela: missões, terminal, painel em quatro seções e janelas de diálogo |
| `css/style.css` | Identidade visual, layout responsivo, divisórias ajustáveis |
| `js/vendor/sql-wasm.js` e `.wasm` | [sql.js](https://github.com/sql-js/sql.js): o SQLite compilado para WebAssembly |
| `js/vendor/terra.js` | Contornos dos continentes para o mapa (Natural Earth, domínio público, via world-atlas) |
| `js/dados.js` | Dados do mundo: cidades, nomes, clubes controlados pelo computador |
| `js/motor.js` | Simulação das partidas minuto a minuto (atributos, tática, cansaço, moral, mando, altitude) |
| `js/jogo.js` | Núcleo: cria o banco, traduz MySQL para SQLite, simula permissões e transações, temporada e finanças |
| `js/guia.js` | Guia de comandos: categorias, definições, sintaxe, erros comuns e referências |
| `js/missoes.js` | As 28 missões, os requisitos de cada uma e as dicas |
| `js/coordenador.js` | Coordenador técnico: análises e recomendações, sempre com a consulta SQL usada |
| `js/ui.js` | Interface: terminal, painel, diagrama EER, animação da partida, diário e relatório |
| `guia.html` | Guia de comandos para imprimir |

## Fluxo de um comando

```
texto digitado → divisão em comandos → classificação (DDL, DML, DQL, DCL, TCL)
  → comandos do jogo interceptados (HELP, DCL, TCL, visões especiais)
  → verificação de permissão → tradução MySQL→SQLite → execução no SQLite
  → resultado, avisos de efeito colateral → atualização das missões e do painel
```

## Tradução de MySQL para SQLite

O estudante escreve SQL no dialeto do MySQL, que é o usado nos cursos. O jogo adapta o que o SQLite não entende: `AUTO_INCREMENT`, `ENUM`, `ENGINE=InnoDB`, `SHOW TABLES`, `SHOW DATABASES`, `DESCRIBE`, `CREATE DATABASE`, `USE`, `START TRANSACTION`, entre outros.

Comandos do MySQL sem equivalente no SQLite, como `ALTER TABLE ... MODIFY`, recebem uma mensagem que explica a diferença e indica o comando possível.

## Permissões e DCL simulados

O SQLite não tem usuários nem privilégios. O jogo simula:

- **tabelas do mundo somente leitura:** `INSERT`, `UPDATE` e `DELETE` nelas recebem o erro 1142;
- **ações por visões:** gatilhos `INSTEAD OF` nas visões (`v_contratacoes`, `v_meu_elenco`, `v_meu_clube`, `v_minha_escalacao`) aplicam as regras do jogo;
- **DCL:** `CREATE USER`, `DROP USER`, `GRANT`, `REVOKE` e `SHOW GRANTS` são interpretados pelo jogo e registrados em tabelas internas; a visão `v_permissoes` mostra o resultado. A tabela `lesoes` não pode ser concedida (dado sensível).

## Transações

`START TRANSACTION`, `COMMIT`, `ROLLBACK` e `SAVEPOINT` usam transações reais do SQLite. Como no MySQL, comandos DDL e DCL fazem *commit* implícito de uma transação aberta. Enquanto há transação aberta, salvar, desfazer e jogar a rodada ficam bloqueados.

## Armazenamento

O banco é exportado e guardado no `localStorage` do navegador a cada comando, junto com o diário do estudante. Nada é enviado para servidores. Versões antigas publicadas em `versoes/` usam chaves de armazenamento próprias, para não misturar o progresso com a versão atual.

## Limitações conhecidas

- Não há modo multijogador nem servidor MySQL; o mundo tem um jogador e 7 clubes do computador.
- O jogo não importa de volta o arquivo `.sqlite` baixado.
- Algumas funções e sintaxes específicas do MySQL não existem no SQLite.
- O progresso depende do navegador: limpar os dados do site apaga o jogo.

## Rodar localmente

O jogo precisa ser servido por HTTP (o WebAssembly não carrega de `file://`):

```
cd jogar
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

## Testes

O repositório de desenvolvimento usa um teste de ponta a ponta em Node.js que joga as 28 missões, três temporadas e confere permissões, transações, requisitos, efeitos colaterais e o coordenador técnico.
