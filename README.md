# Liga SQL

**Jogo educacional para o ensino de Banco de Dados e SQL.** Você dirige um clube de futebol e toda decisão é um comando SQL: funda o clube criando tabelas, contrata inserindo linhas, analisa partidas com consultas, protege dados de saúde com permissões e garante decisões inteiras com transações.

- **Jogar a versão atual (v0.7.1):** https://cleoquintiliano.github.io/ligasql/jogar/
- **Site do projeto:** https://cleoquintiliano.github.io/ligasql/
- **Documentação:** https://cleoquintiliano.github.io/ligasql/docs/

Gratuito, no navegador, sem instalação e sem cadastro. Nenhum dado é coletado: o progresso fica no navegador de quem joga.

## Para quem

- Estudantes de cursos técnicos de **Desenvolvimento de Sistemas** e de **Informática para Internet**, na aprendizagem inicial de SQL.
- Professores de Banco de Dados, que encontram guia do professor, sequência de aulas e relatório do estudante.
- Qualquer pessoa que queira aprender SQL.

## O caminho de aprendizagem

| Módulo | Categoria | Pergunta |
|---|---|---|
| 0 | Pré-requisitos | O que preciso saber antes? |
| 1 | DDL, Linguagem de Definição de Dados | Como os dados serão guardados? |
| 2 | DML, Linguagem de Manipulação de Dados | Que dados guardar, alterar ou remover? |
| 3 | DQL, Linguagem de Consulta de Dados | O que os dados dizem? |
| 4 | DCL, Linguagem de Controle de Dados | Quem pode acessar o quê? |
| 5 | TCL, Linguagem de Controle de Transações | Como garantir tudo ou nada? |

## Documentação

| Documento | Para quem |
|---|---|
| [Como jogar](docs/como-jogar.md) | estudantes e público geral |
| [Guia do professor](docs/guia-do-professor.md) | docentes |
| [Mapa curricular](docs/mapa-curricular.md) | coordenação e pesquisa |
| [Documento de design do jogo](docs/design-do-jogo.md) | pesquisadores e desenvolvedores |
| [Modelo de dados](docs/modelo-de-dados.md) | todos |
| [Arquitetura técnica](docs/arquitetura.md) | desenvolvedores |
| [Privacidade](docs/privacidade.md) e [Acessibilidade](docs/acessibilidade.md) | escolas e famílias |
| [Pesquisa e avaliação](docs/pesquisa-e-avaliacao.md) | pesquisadores |
| [Como citar](docs/como-citar.md) e [Referências](docs/referencias.md) | pesquisadores |

## Versões

O endereço `jogar/` tem sempre a versão atual. As versões anteriores continuam jogáveis em `versoes/`. O que mudou em cada uma está no [CHANGELOG](CHANGELOG.md).

| Versão | Data | Destaque | Links |
|---|---|---|---|
| v0.7.1 (atual) | 10/12/2026 | Fonte Ubuntu e publicação no GitHub Pages | [jogar](https://cleoquintiliano.github.io/ligasql/jogar/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.7.1.html) |
| v0.7.0 | 09/12/2026 | Painel em quatro seções e diagrama do banco inteiro | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.7.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.7.0.html) |
| v0.5.1 | 09/12/2026 | Coordenador técnico, extrato completo e partida animada | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.5.1/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.5.1.html) |
| v0.5.0 | 09/12/2026 | O que falta na missão, diagrama e efeitos colaterais | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.5.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.5.0.html) |
| v0.4.1 | 09/12/2026 | Missões consultáveis, larguras ajustáveis e autoria | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.4.1/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.4.1.html) |
| v0.4.0 | 09/12/2026 | Cinco categorias de comandos SQL | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.4.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.4.0.html) |
| v0.3.0 | 19/11/2026 | Missões só com DDL e DML, sem procedimentos | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.3.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.3.0.html) |
| v0.2.0 | 19/11/2026 | Missões em capítulos, previsões, dicas e diário | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.2.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.2.0.html) |
| v0.1.0 | 12/11/2026 | Primeira versão jogável no navegador | [jogar](https://cleoquintiliano.github.io/ligasql/versoes/v0.1.0/), [notas](https://cleoquintiliano.github.io/ligasql/docs/versoes/v0.1.0.html) |

## Estrutura do repositório

```
index.html      site do projeto (landing page)
jogar/          versão atual do jogo
versoes/        versões anteriores, jogáveis
docs/           documentação (Markdown e HTML)
assets/         estilo do site, fonte Ubuntu, ícone
```

## Rodar no computador

O jogo precisa ser servido por HTTP:

```
cd jogar
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Como citar

BRITO, Cléo Quintiliano Fernandes de. **Liga SQL**: jogo educacional para o ensino de Banco de Dados e SQL. Versão 0.7.1. Londrina, 2026. Produto educacional. Disponível em: https://cleoquintiliano.github.io/ligasql/. Acesso em: dia mês ano.

## Licença

© 2026 Cléo Quintiliano F. de Brito. Licenciado sob [Creative Commons Atribuição-NãoComercial-CompartilhaIgual 4.0 Internacional (CC BY-NC-SA 4.0)](LICENSE): é permitido usar, copiar e adaptar para fins não comerciais, desde que o autor seja citado e as adaptações usem a mesma licença. Componentes de terceiros mantêm as próprias licenças ([TERCEIROS.md](TERCEIROS.md)).

## Autor

Cléo Quintiliano F. de Brito, professor de Computação, mestrando do Mestrado Profissional em Ensino de Computação (ProfComp), Universidade Estadual do Norte do Paraná (UENP).

Orientador: Prof. Dr. Rogério Ferreira da Silva (Universidade Federal do Paraná, UFPR).
