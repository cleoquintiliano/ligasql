# Guia do professor

Este guia ajuda a planejar o uso da Liga SQL em aulas de Banco de Dados. O jogo foi pensado para cursos técnicos de nível médio (Desenvolvimento de Sistemas e Informática para Internet), na fase de aprendizagem inicial da linguagem SQL, e pode ser usado também em cursos de graduação, cursos livres ou estudo individual.

## Objetivo de aprendizagem

Ao final do percurso, espera-se que o estudante seja capaz de:

1. distinguir as cinco categorias de comandos SQL (DDL, DML, DQL, DCL e TCL) pela pergunta que cada uma responde;
2. criar e alterar a estrutura de um banco com restrições de integridade (chave primária, chave estrangeira, NOT NULL, CHECK);
3. inserir, alterar e remover dados com segurança, usando WHERE;
4. responder perguntas sobre os dados com consultas que usam filtros, ordenação, agregação, agrupamento e junções;
5. aplicar o princípio do menor privilégio com GRANT e REVOKE e reconhecer dado pessoal sensível no sentido da LGPD;
6. explicar e usar transações (COMMIT, ROLLBACK, SAVEPOINT) para garantir atomicidade.

O nível de profundidade, descrito com a taxonomia revisada de Bloom (ANDERSON; KRATHWOHL, 2001), vai de lembrar e compreender (identificar a categoria e o efeito de um comando) até aplicar e analisar (escrever o comando para uma situação nova e interpretar o resultado de uma consulta).

### Habilidades da BNCC da Computação

O percurso trabalha como alvo principal as habilidades (EM13CO12), sobre gestão e análise de informações a partir de dados; (EM13CO02), sobre refinamentos da especificação à implementação, presente na modelagem e na criação das tabelas; e (EM13CO26), sobre direito digital, presente no tratamento do dado sensível e no controle de acesso. Como secundárias, trabalha (EM13CO08), (EM13CO09), (EM13CO13) e (EM13CO01), e contribui de forma indireta ou parcial para (EM13CO11), (EM13CO06), (EM13CO15) e (EM13CO21). A relação completa, com o texto de cada habilidade, o local do jogo em que é trabalhada, atividades sugeridas e as habilidades dos anos finais do Ensino Fundamental, está no [Mapa curricular](mapa-curricular.html).

## Pré-requisitos

O módulo 0 do jogo faz um diagnóstico rápido, sem nota, de quatro pré-requisitos:

| Código | Pré-requisito | Como é verificado |
|---|---|---|
| P1 | Modelagem conceitual: ler um Diagrama Entidade-Relacionamento (entidade, atributo, relacionamento e cardinalidade) | Pergunta sobre o relacionamento entre Clube e Jogador |
| P2 | Modelo relacional: tabela, linha, coluna, chave primária e chave estrangeira; o relacionamento 1:N vira chave estrangeira no lado N | Pergunta sobre onde fica a chave estrangeira |
| P3 | Lógica de programação: tipos de dados, operadores relacionais e lógicos | Duas perguntas: tipos de dados e o valor de uma condição composta |
| P4 | Letramento digital: usar o navegador, digitar e corrigir texto, copiar e colar | Observado pelo professor no uso do terminal |

As respostas ficam no Diário do estudante e no relatório. Quem errar recebe uma revisão curta e segue em frente; o professor vê no relatório o que precisa ser retomado.

## Organização das aulas

São 28 missões: 4 de diagnóstico e 24 de conteúdo (DDL 5, DML 5, DQL 6, DCL 4, TCL 4). Com 5 a 10 minutos por missão, o percurso completo leva de 3 a 4 horas.

### Opção A: cinco aulas de 50 minutos (recomendada)

| Aula | Conteúdo | Missões |
|---|---|---|
| 1 | Apresentação, diagnóstico e DDL | Módulo 0 e Módulo 1 |
| 2 | DML | Módulo 2 |
| 3 | DQL | Módulo 3 (inclui jogar a primeira rodada) |
| 4 | DCL e LGPD | Módulo 4 |
| 5 | TCL e fechamento | Módulo 5, reflexões e relatório |

### Opção B: três aulas de 50 minutos (compacta)

| Aula | Conteúdo | Missões essenciais | Podem virar desafio extra |
|---|---|---|---|
| 1 | Diagnóstico, DDL e DML | Módulos 0, 1 e 2 | DROP TABLE |
| 2 | DQL | Módulo 3 | HAVING |
| 3 | DCL e TCL | Módulos 4 e 5 | SAVEPOINT, atomicidade |

## Momentos de cada aula

1. **Abertura (5 min):** apresente a situação do módulo e a pergunta da categoria (por exemplo, "Como os dados serão guardados?").
2. **Jogo (35 min):** os estudantes avançam nas missões. Antes de executar, cada missão pede uma previsão; isso ajuda a perceber concepções equivocadas.
3. **Socialização (10 min):** discuta os erros mais comuns da turma (os códigos de erro aparecem no Diário) e as respostas da reflexão do fim do módulo.

## Recursos do jogo que apoiam o professor

| Recurso | Onde | Como usar em aula |
|---|---|---|
| Dicas em três níveis | Em cada missão | Pista, modelo com lacunas e exemplo completo. O relatório registra quantas dicas cada estudante usou. |
| Lista "O que a missão pede" | Em cada missão | Mostra o que já foi cumprido; reduz a dependência do professor para conferir. |
| Reflexão ao fim de cada módulo | Ao concluir o módulo | Duas perguntas orientadoras; as respostas vão para o relatório. |
| Guia de comandos | Banco de dados > Guia de comandos | Definição de cada categoria, sintaxe, exemplos e erros comuns. Há versão para imprimir. |
| Diagrama do banco | Banco de dados > Diagrama | Mostra o banco inteiro no estilo do MySQL Workbench e evolui a cada comando. |
| Coordenador técnico | Clube > Coordenador | Análises com a consulta SQL que as produziu; bom ponto de partida para discutir DQL. |
| Relatório | Progresso > Relatório | Arquivo .txt com missões, tempos, dicas, previsões, erros, conquistas, reflexões e o registro de comandos. |

## Avaliação

Sugestões de evidências de aprendizagem, sem depender de pontuação do jogo:

- **relatório do estudante:** missões concluídas, previsões corretas, erros que foram corrigidos e qualidade das reflexões;
- **autonomia:** o relatório mostra quantas dicas cada estudante usou em cada missão;
- **atividade de transferência:** depois do jogo, peça uma consulta ou um CREATE TABLE para um contexto diferente do futebol (biblioteca, loja, escola).

As conquistas do jogo estão ligadas a conceitos (integridade referencial, transação, menor privilégio) e não a ranking, para evitar comparação entre estudantes.

## Cuidados

- **Identificação:** o jogo pede apenas apelido e código da turma. Oriente os estudantes a não usarem nome completo.
- **Dados no navegador:** o progresso fica no navegador usado. Em laboratórios com perfis apagados ao fim do dia, peça o relatório ao final de cada aula.
- **Diferenças do MySQL:** o jogo usa SQLite no navegador e adapta a sintaxe do MySQL. As diferenças estão descritas em [Arquitetura técnica](arquitetura.html) e o jogo avisa quando um comando não existe nesta versão.

## Referências

ANDERSON, L. W.; KRATHWOHL, D. R. (ed.). **A taxonomy for learning, teaching, and assessing**: a revision of Bloom's taxonomy of educational objectives. New York: Longman, 2001.
