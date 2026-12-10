# Documento de design do jogo

Este documento descreve as decisões de design da Liga SQL: o que o estudante faz, por que faz e como cada elemento do jogo se relaciona com a aprendizagem de SQL.

## Visão

| Item | Descrição |
|---|---|
| Gênero | Simulação de gestão esportiva (gestão de clube de futebol) com mecânica central baseada em linguagem |
| Plataforma | Navegador (computador, tablet e celular), sem instalação e sem conta |
| Público | Estudantes de cursos técnicos de Desenvolvimento de Sistemas e de Informática para Internet; qualquer pessoa iniciante em SQL |
| Duração do percurso | 3 a 4 horas para as 28 missões; a temporada continua depois |
| Objetivo de aprendizagem | Aprendizagem inicial das cinco categorias de comandos SQL (DDL, DML, DQL, DCL e TCL) |

## Princípio central: o comando é a mecânica

Na Liga SQL não existe botão para contratar, escalar ou mudar a tática. **Toda ação no mundo do jogo é um comando SQL** executado num banco de dados real (SQLite rodando no navegador). Isso tem três consequências de design:

1. **O conteúdo não é um enfeite do jogo.** Aprender SQL é a única forma de jogar; o jogo não pode ser vencido contornando o conteúdo.
2. **O banco é o estado do jogo.** Elenco, finanças, partidas e permissões são tabelas e visões que o estudante consulta. O resultado de uma decisão aparece no próprio banco.
3. **O erro faz parte do jogo.** Mensagens do banco (com os códigos do MySQL) explicam a regra violada; restrições de integridade e permissões funcionam como regras do mundo.

## Ciclo de jogo

```
situação da missão → previsão → comando SQL → resposta do banco → efeito no clube → nova situação
```

No ciclo maior, cada rodada da temporada gera dados novos (partidas, eventos, finanças), que alimentam as consultas das missões de DQL e as decisões do clube.

## Narrativa e mundo

- **Premissa:** o estudante funda um clube e precisa registrá-lo na federação. O estatuto da federação exige uma estrutura de tabelas com restrições; o registro só é aprovado quando o banco cumpre o estatuto.
- **Mundo:** 8 clubes (o do estudante e 7 controlados pelo computador), cidades reais com altitude e população, jogadores com atributos, partidas simuladas minuto a minuto.
- **Regras do mundo como permissões:** as tabelas do mundo são somente leitura. O estudante age por visões (`v_meu_clube`, `v_meu_elenco`, `v_contratacoes`). Tentar `UPDATE jogadores SET finalizacao = 99;` recebe o erro 1142, como num servidor real.
- **LGPD no enredo:** a tabela `lesoes` guarda dado de saúde e não pode ser lida pelo técnico, que usa `v_disponibilidade`.

## Elementos de jogo e sua função pedagógica

| Elemento | Como funciona | Função pedagógica |
|---|---|---|
| Missões em módulos | Cinco módulos na ordem DDL, DML, DQL, DCL, TCL, mais um diagnóstico | Sequência do simples ao complexo; a categoria fica sempre visível |
| Situação, conceito e desafio | Toda missão tem um problema do clube, a explicação do conceito e o que fazer | Contexto significativo antes da sintaxe |
| Previsão | Antes de executar, o estudante prevê o resultado | Revela concepções equivocadas e prepara a interpretação do resultado |
| Lista "O que a missão pede" | Itens conferidos no banco a cada comando | Feedback imediato e específico; evita falha silenciosa |
| Dicas em três níveis | Pista, modelo com lacunas e exemplo completo, só quando pedidas | Apoio que pode ser retirado aos poucos; o uso fica registrado |
| Mensagens de erro e efeitos colaterais | Códigos do MySQL e avisos de dados perdidos ou preenchidos com NULL | O erro vira explicação da regra |
| Desfazer | Volta ao estado anterior, com confirmação | Segurança para experimentar |
| Conquistas | Ligadas a conceitos (integridade, transação, menor privilégio) | Reconhecimento do aprendizado, sem ranking nem comparação |
| Reflexão por módulo | Duas perguntas ao concluir o módulo | Metacognição; material para o professor |
| Diagrama EER | Banco inteiro em camadas, atualizado a cada comando | Liga o comando escrito ao modelo do banco |
| Coordenador técnico | Análises e recomendações que mostram a consulta SQL usada | Modelagem de especialista: mostra como um profissional pergunta aos dados |
| Partida animada | Simulação visual dos jogos | Motivação e dados novos para consultar |

## Progressão e dificuldade

- **Diagnóstico** (módulo 0): sem nota; mostra ao estudante e ao professor o que revisar.
- **Bloqueio por módulo:** uma missão só conclui quando os módulos anteriores estão completos, para manter a ordem das categorias.
- **Consultas de apoio:** nas primeiras missões de DML, o jogo oferece consultas prontas, porque DQL só é estudada no módulo 3.
- **Profundidade:** a taxonomia revisada de Bloom (ANDERSON; KRATHWOHL, 2001) orienta os níveis: lembrar e compreender no diagnóstico e nas previsões; aplicar nos desafios; analisar nas missões de agregação, junção e na leitura do coordenador técnico.

## O que o jogo evita, de propósito

- **Ranking entre estudantes:** pode desmotivar quem está começando.
- **Pontos por velocidade:** o objetivo é entender, não digitar rápido.
- **Botões que fazem o trabalho do SQL:** o coordenador técnico recomenda, mas quem executa é o estudante.
- **Coleta de dados:** tudo fica no navegador (veja [Privacidade](privacidade.html)).

## Trabalhos relacionados

O SQLand (MENEZES et al., 2024) é um jogo educacional brasileiro para ensino de SQL avaliado com estudantes, em que o jogador monta comandos por cliques e vê o SQL gerado. A Liga SQL se diferencia por exigir a escrita do SQL, por cobrir também DCL e TCL e por tratar proteção de dados (LGPD) como parte das regras do mundo. A organização em cinco sublinguagens também é adotada por Menezes et al. (2024).

## Referências

ANDERSON, L. W.; KRATHWOHL, D. R. (ed.). **A taxonomy for learning, teaching, and assessing**: a revision of Bloom's taxonomy of educational objectives. New York: Longman, 2001.

MENEZES, G. J. de; HATHERLY, R. M.; OLIVEIRA, E. G. de; CLASSE, T. M. de. SQLand: aprendendo SQL com suporte de um jogo digital educacional. **RENOTE: Revista Novas Tecnologias na Educação**, Porto Alegre, v. 22, n. 1, p. 426-435, jul. 2024.
