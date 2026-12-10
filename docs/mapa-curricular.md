# Mapa curricular

Este documento relaciona a Liga SQL aos documentos que orientam o currículo da educação básica e da educação profissional técnica no Brasil. Ele é um ponto de partida: o professor deve conferir as habilidades e os perfis no texto oficial da sua rede e do plano de curso.

## Educação profissional técnica de nível médio

O Catálogo Nacional de Cursos Técnicos (CNCT), em sua quarta edição (BRASIL, 2020), organiza os cursos por eixo tecnológico. A Liga SQL foi pensada para dois cursos do eixo Informação e Comunicação:

| Curso | Onde o jogo contribui |
|---|---|
| Técnico em Desenvolvimento de Sistemas | Modelagem e implementação de bancos de dados relacionais; escrita de comandos SQL para persistência e consulta; integridade e segurança dos dados |
| Técnico em Informática para Internet | Bancos de dados para aplicações web; consultas que alimentam páginas e relatórios; controle de acesso e proteção de dados pessoais |

No ensino médio integrado ou concomitante, o jogo cabe na unidade curricular de Banco de Dados (ou equivalente), na fase de introdução à linguagem SQL, depois da modelagem conceitual e lógica.

## Computação na educação básica

A Resolução CNE/CEB nº 1, de 4 de outubro de 2022, define normas sobre Computação na Educação Básica em complemento à BNCC (BRASIL, 2022), organizadas em três eixos: Pensamento Computacional, Mundo Digital e Cultura Digital. A Liga SQL se relaciona com os três:

| Eixo | Relação com o jogo |
|---|---|
| Pensamento Computacional | Decompor um problema do clube em consultas; abstrair o mundo do jogo em tabelas e relacionamentos; escrever instruções precisas para o banco executar |
| Mundo Digital | Como os dados são representados e guardados (tipos, tabelas, chaves); como sistemas garantem consistência (restrições, transações) |
| Cultura Digital | Proteção de dados pessoais e sensíveis, princípio do menor privilégio e responsabilidade no uso de dados (LGPD) |

As habilidades específicas do ensino médio devem ser conferidas no documento oficial; este mapa não atribui códigos de habilidade para evitar correspondências imprecisas.

## Legislação de proteção de dados

| Norma | Onde aparece no jogo |
|---|---|
| Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/2018 (BRASIL, 2018) | Missão sobre dado sensível (lesões são dado de saúde); acesso restrito à tabela `lesoes`; consulta pela visão `v_disponibilidade` |
| Estatuto Digital da Criança e do Adolescente (ECA Digital), Lei nº 15.211/2025 (BRASIL, 2025) | O próprio produto: sem coleta de dados, sem conta, sem publicidade, identificação só por apelido (veja [Privacidade](privacidade.html)) |

## Conteúdos de Banco de Dados por módulo

| Módulo | Conteúdos |
|---|---|
| 0, Pré-requisitos | Diagrama Entidade-Relacionamento, modelo relacional, tipos de dados, lógica booleana |
| 1, DDL | CREATE DATABASE, CREATE TABLE, tipos, PRIMARY KEY, FOREIGN KEY, NOT NULL, CHECK, ALTER TABLE, DROP TABLE |
| 2, DML | INSERT, UPDATE e DELETE com WHERE; inserção e alteração por visões |
| 3, DQL | SELECT, WHERE, AND/OR, ORDER BY, LIMIT, COUNT/SUM/AVG/MIN/MAX, GROUP BY, HAVING, INNER JOIN |
| 4, DCL | CREATE USER, GRANT, REVOKE, SHOW GRANTS, menor privilégio, dado sensível |
| 5, TCL | START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, atomicidade |

## Referências

BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Resolução nº 2, de 15 de dezembro de 2020. Aprova a quarta edição do Catálogo Nacional de Cursos Técnicos. Brasília, DF: MEC, 2020.

BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Resolução nº 1, de 4 de outubro de 2022. Normas sobre Computação na Educação Básica: complemento à BNCC. **Diário Oficial da União**, Brasília, DF, 6 out. 2022. Seção 1, p. 33.

BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018.

BRASIL. Lei nº 15.211, de 17 de setembro de 2025. Dispõe sobre a proteção de crianças e adolescentes em ambientes digitais (Estatuto Digital da Criança e do Adolescente). Brasília, DF: Presidência da República, 2025.
