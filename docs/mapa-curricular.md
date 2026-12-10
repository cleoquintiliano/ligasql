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

A Resolução CNE/CEB nº 1, de 4 de outubro de 2022, define normas sobre Computação na Educação Básica em complemento à BNCC (BRASIL, 2022b). As habilidades estão no documento Computação: complemento à BNCC, anexo ao Parecer CNE/CEB nº 2/2022 (BRASIL, 2022a), organizadas em três eixos: Pensamento Computacional, Mundo Digital e Cultura Digital. Os textos das habilidades abaixo foram conferidos na ferramenta de busca de habilidades organizada por Brackmann ([20--]), adaptada do documento oficial.

A BNCC da Computação não tem uma habilidade exclusiva de banco de dados. Por isso, a relação foi feita em três níveis, conforme o quanto o jogo trabalha cada habilidade:

- **Alvo principal:** a habilidade é trabalhada diretamente pelas missões e pode ser objetivo de aprendizagem declarado da aula.
- **Secundária:** a habilidade é trabalhada de forma relevante, mas não é o foco do percurso.
- **Indireta ou parcial:** o jogo contribui para parte da habilidade ou serve de ponto de partida para uma atividade proposta pelo professor.

### Ensino Médio: alvo principal

| Habilidade | Onde é trabalhada no jogo |
|---|---|
| **(EM13CO12)** Produzir, analisar, gerir e compartilhar informações a partir de dados, utilizando princípios de ciência de dados. | Módulo 2 (DML): gerir os dados do clube com INSERT, UPDATE e DELETE. Módulo 3 (DQL): extrair informação dos dados com filtros, ordenação, agregação, agrupamento e junções; analisar os lances das partidas (chutes, xG, desarmes). Coordenador técnico e Finanças: decisões baseadas em consultas. O documento oficial cita bancos de dados entre as ferramentas da ciência de dados. |
| **(EM13CO02)** Explorar e construir a solução de problemas por meio de refinamentos, utilizando diversos níveis de abstração desde a especificação até a implementação. | Módulo 0: modelo conceitual (Diagrama Entidade-Relacionamento) e modelo relacional. Módulo 1 (DDL): o estatuto da federação é a especificação; o estudante implementa as tabelas com CREATE TABLE e refina a estrutura com ALTER TABLE. O diagrama EER do jogo mostra o modelo resultante. |
| **(EM13CO26)** Aplicar os conceitos e pressupostos do direito digital em sua conduta e experiências com o cotidiano da cultura digital, bem como na produção e uso de artefatos computacionais. | Módulo 4 (DCL): a tabela de lesões é dado de saúde, um dado pessoal sensível na LGPD; o estudante restringe o acesso a ela, usa a visão `v_disponibilidade` e aplica o princípio do menor privilégio com GRANT e REVOKE ao criar uma conta para a imprensa. O documento oficial cita a LGPD e a decisão sobre que dados um software pode coletar. |

### Ensino Médio: secundárias

| Habilidade | Onde é trabalhada no jogo |
|---|---|
| **(EM13CO08)** Entender como mudanças na tecnologia afetam a segurança, incluindo novas maneiras de preservar sua privacidade e dados pessoais on-line, reportando suspeitas e buscando ajuda em situações de risco. | Módulo 4 (DCL): contas, privilégios e recusa de acesso (erro 1142) mostram como um sistema protege dados pessoais. A parte da habilidade sobre a conduta pessoal on-line e a denúncia de situações de risco fica para outras atividades. |
| **(EM13CO09)** Identificar tecnologias digitais, sua presença e formas de uso, nas diferentes atividades no mundo do trabalho. | Todo o percurso: SQL no dialeto do MySQL, sistema gerenciador de banco de dados, diagrama no estilo do MySQL Workbench e mensagens de erro com os códigos do MySQL, as mesmas ferramentas do trabalho do técnico. O documento oficial cita a organização de banco de dados entre essas tecnologias. |
| **(EM13CO13)** Analisar e utilizar as diferentes formas de representação e consulta a dados em formato digital para pesquisas científicas. | Módulos 1 e 3: representação de dados em tabelas, tipos, chaves e visões; consultas com SELECT. O jogo trabalha a representação e a consulta; a aplicação em pesquisa científica e em buscadores fica a cargo do professor. |
| **(EM13CO01)** Explorar e construir a solução de problemas por meio da reutilização de partes de soluções existentes. | Visões reaproveitam consultas prontas; as dicas trazem modelos com lacunas para adaptar; o Coordenador técnico mostra consultas que o estudante leva ao terminal e modifica. |

### Ensino Médio: indiretas ou parciais

| Habilidade | Como o jogo contribui |
|---|---|
| **(EM13CO11)** Criar e explorar modelos computacionais simples para simular e fazer previsões, identificando sua importância no desenvolvimento científico. | O estudante explora uma simulação (partidas, temporadas, finanças) e faz previsões antes de executar cada comando, mas não cria o modelo. Atividade sugerida: discutir que variáveis o motor de partida usa (atributos, tática, cansaço, altitude) e testar hipóteses com consultas aos resultados. |
| **(EM13CO06)** Avaliar software levando em consideração diferentes características e métricas associadas. | Atividade sugerida: avaliar o próprio jogo com critérios como usabilidade, correção, privacidade e acessibilidade, comparando com outro jogo de SQL. |
| **(EM13CO15)** Analisar a interação entre usuários e artefatos computacionais, abordando aspectos da experiência do usuário e promovendo reflexão sobre a qualidade do uso dos artefatos nas esferas do trabalho, do lazer e do estudo. | Atividade sugerida: analisar a interface do jogo (painel em seções, terminal, acessibilidade por teclado, uso no celular) a partir da página de [Acessibilidade](acessibilidade.html). |
| **(EM13CO21)** Comunicar ideias complexas de forma clara por meio de objetos digitais como mapas conceituais, infográficos, hipertextos e outros. | O diagrama EER comunica a estrutura do banco. Atividade sugerida: o estudante produz o diagrama de um banco para outro contexto (biblioteca, loja, escola) e o apresenta à turma. |

### Ensino Fundamental, anos finais: parciais

O jogo foi pensado para o Ensino Médio e para a educação profissional. Com turmas do 8º ou do 9º ano, ele pode ser usado com mediação maior do professor, contribuindo para parte das habilidades abaixo.

| Habilidade | Como o jogo contribui |
|---|---|
| **(EF06CO01)** Classificar informações, agrupando-as em coleções (conjuntos) e associando cada coleção a um "tipo de dados". Aparece também com o código (EF69CO01). | Cada tabela é uma coleção de registros e cada coluna tem um tipo de dado (INT, VARCHAR, CHAR). |
| **(EF06CO08)** Compreender e utilizar diferentes formas de armazenar, manipular, compactar e recuperar arquivos, documentos e metadados. Aparece também com o código (EF69CO08). | Armazenar e recuperar dados em tabelas; o jogo salva o banco no navegador e permite baixá-lo como arquivo .sqlite. A compactação não é trabalhada. |
| **(EF07CO01)** Criar soluções de problemas para os quais seja adequado o uso de registros e matrizes unidimensionais para descrever suas informações e automatizá-las usando uma linguagem de programação. | Cada linha de uma tabela é um registro; o estudante descreve as informações do clube em registros e as manipula com SQL. |
| **(EF07CO02)** Analisar programas para detectar e remover erros, ampliando a confiança na sua correção. | As mensagens de erro no formato do MySQL e o botão Desfazer levam o estudante a analisar o comando, localizar o erro e corrigi-lo antes de executar de novo. |
| **(EF09CO02)** Construir soluções computacionais de problemas de diferentes áreas do conhecimento, de forma individual e colaborativa, selecionando as estruturas de dados e técnicas adequadas, aperfeiçoando e articulando saberes escolares. | Modelar o clube em tabelas relacionadas e escolher tipos e restrições adequados. |
| **(EF08CO08)** Distinguir os tipos de dados pessoais que são solicitados em espaços digitais e os riscos associados. | O dado de saúde (lesões) como dado sensível; o jogo pede só apelido e explica por quê. |
| **(EF08CO10)** Discutir questões sobre segurança e privacidade relacionadas ao uso dos ambientes virtuais. | Permissões, menor privilégio e acesso restrito no Módulo 4. |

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

BRACKMANN, Christian Puhlmann. **BNCC Computação**: busca de habilidades. Adaptado de Computação: complemento à BNCC. [S. l.]: Instituto Federal Farroupilha, [20--]. Disponível em: https://www.computacional.com.br/bncc/. Acesso em: 10 dez. 2026.

BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Resolução nº 2, de 15 de dezembro de 2020. Aprova a quarta edição do Catálogo Nacional de Cursos Técnicos. Brasília, DF: MEC, 2020.

BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Parecer CNE/CEB nº 2, de 17 de fevereiro de 2022. Normas sobre Computação na Educação Básica: complemento à BNCC. Brasília, DF: MEC, 2022a. Homologado por despacho do Ministro de Estado da Educação publicado no **Diário Oficial da União** em 3 out. 2022.

BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Resolução nº 1, de 4 de outubro de 2022. Normas sobre Computação na Educação Básica: complemento à BNCC. **Diário Oficial da União**, Brasília, DF, 6 out. 2022b. Seção 1, p. 33.

BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018.

BRASIL. Lei nº 15.211, de 17 de setembro de 2025. Dispõe sobre a proteção de crianças e adolescentes em ambientes digitais (Estatuto Digital da Criança e do Adolescente). Brasília, DF: Presidência da República, 2025.
