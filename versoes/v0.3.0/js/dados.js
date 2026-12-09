// Dados fixos do mundo da demonstração.
// Coordenadas, altitudes e populações são aproximadas e servem só ao jogo.
(function (raiz) {
  const CIDADES = [
    // id, nome, país, continente, latitude, longitude, altitude (m), população (mil hab.)
    [1, 'Londrina', 'Brasil', 'América do Sul', -23.3, -51.2, 610, 580],
    [2, 'Curitiba', 'Brasil', 'América do Sul', -25.4, -49.3, 935, 1800],
    [3, 'São Paulo', 'Brasil', 'América do Sul', -23.5, -46.6, 760, 11500],
    [4, 'Rio de Janeiro', 'Brasil', 'América do Sul', -22.9, -43.2, 5, 6200],
    [5, 'Belo Horizonte', 'Brasil', 'América do Sul', -19.9, -43.9, 850, 2300],
    [6, 'Salvador', 'Brasil', 'América do Sul', -13.0, -38.5, 10, 2400],
    [7, 'Recife', 'Brasil', 'América do Sul', -8.1, -34.9, 5, 1500],
    [8, 'Fortaleza', 'Brasil', 'América do Sul', -3.7, -38.5, 20, 2400],
    [9, 'Manaus', 'Brasil', 'América do Sul', -3.1, -60.0, 90, 2100],
    [10, 'Belém', 'Brasil', 'América do Sul', -1.5, -48.5, 10, 1300],
    [11, 'Porto Alegre', 'Brasil', 'América do Sul', -30.0, -51.2, 10, 1300],
    [12, 'Goiânia', 'Brasil', 'América do Sul', -16.7, -49.3, 750, 1400],
    [13, 'Florianópolis', 'Brasil', 'América do Sul', -27.6, -48.5, 5, 540],
    [14, 'Maringá', 'Brasil', 'América do Sul', -23.4, -51.9, 550, 410],
    [15, 'Buenos Aires', 'Argentina', 'América do Sul', -34.6, -58.4, 25, 3100],
    [16, 'Córdoba', 'Argentina', 'América do Sul', -31.4, -64.2, 390, 1400],
    [17, 'La Paz', 'Bolívia', 'América do Sul', -16.5, -68.1, 3640, 760],
    [18, 'Quito', 'Equador', 'América do Sul', -0.2, -78.5, 2850, 2000],
    [19, 'Bogotá', 'Colômbia', 'América do Sul', 4.7, -74.1, 2640, 7900],
    [20, 'Montevidéu', 'Uruguai', 'América do Sul', -34.9, -56.2, 40, 1300],
    [21, 'Cidade do México', 'México', 'América do Norte', 19.4, -99.1, 2240, 9200],
    [22, 'Toronto', 'Canadá', 'América do Norte', 43.7, -79.4, 80, 2800],
    [23, 'Nova York', 'Estados Unidos', 'América do Norte', 40.7, -74.0, 10, 8300],
    [24, 'Lisboa', 'Portugal', 'Europa', 38.7, -9.1, 50, 550],
    [25, 'Madri', 'Espanha', 'Europa', 40.4, -3.7, 650, 3300],
    [26, 'Hamburgo', 'Alemanha', 'Europa', 53.6, 10.0, 10, 1800],
    [27, 'Londres', 'Reino Unido', 'Europa', 51.5, -0.1, 20, 8900],
    [28, 'Paris', 'França', 'Europa', 48.9, 2.4, 35, 2100],
    [29, 'Roma', 'Itália', 'Europa', 41.9, 12.5, 20, 2800],
    [30, 'Istambul', 'Turquia', 'Europa', 41.0, 29.0, 40, 15500],
    [31, 'Cairo', 'Egito', 'África', 30.0, 31.2, 25, 10000],
    [32, 'Lagos', 'Nigéria', 'África', 6.5, 3.4, 40, 15000],
    [33, 'Nairóbi', 'Quênia', 'África', -1.3, 36.8, 1795, 4400],
    [34, 'Joanesburgo', 'África do Sul', 'África', -26.2, 28.0, 1750, 5600],
    [35, 'Luanda', 'Angola', 'África', -8.8, 13.2, 10, 2500],
    [36, 'Dubai', 'Emirados Árabes', 'Ásia', 25.2, 55.3, 5, 3500],
    [37, 'Mumbai', 'Índia', 'Ásia', 19.1, 72.9, 15, 12400],
    [38, 'Tóquio', 'Japão', 'Ásia', 35.7, 139.7, 40, 14000],
    [39, 'Osaka', 'Japão', 'Ásia', 34.7, 135.5, 10, 2700],
    [40, 'Seul', 'Coreia do Sul', 'Ásia', 37.6, 127.0, 40, 9700],
    [41, 'Pequim', 'China', 'Ásia', 39.9, 116.4, 45, 21500],
    [42, 'Sydney', 'Austrália', 'Oceania', -33.9, 151.2, 60, 5300],
    [43, 'Auckland', 'Nova Zelândia', 'Oceania', -36.8, 174.8, 30, 1700]
  ];

  // Clubes controlados pelo computador (nomes fictícios).
  const CLUBES_CPU = [
    // id, nome, sigla, cidade_id, cor principal, cor secundária, reputação
    [2, 'Real Andino', 'RAN', 17, '#1d4fa3', '#f2c230', 62],
    [3, 'Atlético Sakura', 'SAK', 39, '#d6336c', '#ffffff', 60],
    [4, 'Leões de Lagos', 'LEO', 32, '#1f8a4c', '#f4f4f4', 58],
    [5, 'Nordsee FC', 'NOR', 26, '#2b2d42', '#8ecae6', 61],
    [6, 'Deportivo Pampa', 'DPA', 16, '#6a1b9a', '#ffd166', 59],
    [7, 'Maple United', 'MAP', 22, '#c1121f', '#fdf0d5', 57],
    [8, 'Sporting Atlântico', 'SAT', 24, '#0f766e', '#e9c46a', 60]
  ];

  const PRENOMES = ['Caio', 'Davi', 'Enzo', 'Ícaro', 'Kauã', 'Luan', 'Matheus', 'Nathan', 'Otávio', 'Pietro',
    'Rafael', 'Samuel', 'Thiago', 'Vítor', 'Yuri', 'Bruno', 'Diego', 'Gabriel', 'Hugo', 'Igor',
    'João', 'Lucas', 'Marcos', 'Nicolas', 'Paulo', 'Renan', 'Sérgio', 'Tomás', 'Wesley', 'Alan',
    'Kenji', 'Haruto', 'Amadou', 'Chidi', 'Femi', 'Kwame', 'Lars', 'Jonas', 'Mateo', 'Santiago',
    'Thiago', 'Emil', 'Noah', 'Liam', 'Omar', 'Karim', 'Yusuf', 'Andrés', 'Facundo', 'Joaquín'];
  const SOBRENOMES = ['Almeida', 'Barbosa', 'Cardoso', 'Duarte', 'Esteves', 'Ferraz', 'Gomes', 'Honorato', 'Ito', 'Jardim',
    'Klein', 'Lacerda', 'Macedo', 'Nogueira', 'Okafor', 'Pacheco', 'Queiroz', 'Rezende', 'Sato', 'Teixeira',
    'Uchoa', 'Vieira', 'Weber', 'Xavier', 'Yamada', 'Zanetti', 'Adeyemi', 'Brandt', 'Castillo', 'Diallo',
    'Eriksen', 'Fonseca', 'Garrido', 'Hansen', 'Iwu', 'Jensen', 'Kimura', 'Lopes', 'Mensah', 'Navarro',
    'Ortega', 'Pereira', 'Quintana', 'Rocha', 'Silveira', 'Tanaka', 'Urquiza', 'Valente', 'Moreira', 'Bastos'];

  // O estatuto proíbe nomes de clubes reais (marca registrada). Lista curta para a demonstração.
  const NOMES_PROIBIDOS = ['flamengo', 'corinthians', 'palmeiras', 'são paulo fc', 'santos', 'vasco', 'fluminense',
    'botafogo', 'grêmio', 'gremio', 'internacional', 'cruzeiro', 'atlético mineiro', 'atletico mineiro', 'athletico',
    'coritiba', 'londrina esporte clube', 'bahia', 'vitória', 'fortaleza esporte clube', 'ceará', 'sport recife',
    'real madrid', 'barcelona', 'manchester', 'liverpool', 'chelsea', 'arsenal', 'juventus', 'milan', 'inter de milão',
    'bayern', 'boca juniors', 'river plate', 'psg', 'paris saint-germain', 'benfica', 'porto', 'ajax'];

  const TATICAS = ['equilibrada', 'ofensiva', 'defensiva', 'contra-ataque', 'pressao_alta'];

  const VERBA_INICIAL = 50000000;
  const PATROCINIO_SEMANAL = 350000;
  const PREMIO_VITORIA = 300000;
  const PREMIO_EMPATE = 100000;
  const PREMIO_CAMPEAO = 3000000;
  const LIMITE_ELENCO = 25;
  const MINIMO_ELENCO = 14;
  const CAPACIDADE_MAXIMA_INICIAL = 15000;
  const ANO_INICIAL = 2026;

  const dados = {
    CIDADES, CLUBES_CPU, PRENOMES, SOBRENOMES, NOMES_PROIBIDOS, TATICAS,
    VERBA_INICIAL, PATROCINIO_SEMANAL, PREMIO_VITORIA, PREMIO_EMPATE, PREMIO_CAMPEAO,
    LIMITE_ELENCO, MINIMO_ELENCO, CAPACIDADE_MAXIMA_INICIAL, ANO_INICIAL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = dados;
  else raiz.DADOS = dados;
})(typeof window !== 'undefined' ? window : globalThis);
