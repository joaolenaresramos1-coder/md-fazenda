// viagem.js: a viagem que o mapa mostra. Troque os campos para fazer o mapa de outra viagem.
// Este é o exemplo do vídeo: a viagem de Cabral, em 1500 (datas da carta de Pero Vaz de Caminha).
// Se a caixa sair da área do terra.js, gere outro com skill/faz_terra.js.
window.VIAGEM = {
  titulo: 'A viagem de Cabral',          // na cartela do canto de cima à esquerda
  subtitulo: 'ANNO · M · D',             // linha pequena embaixo do título
  inicio: [1500, 3, 9],                  // data do dia 0 (ano, mês, dia); a data da cartela anda a partir dela
  caixa: [-73, 32, 46, -24],             // longitude oeste, longitude leste, latitude do topo, latitude da base (graus)
  // lugares com data: dia = dias desde o início; dx, dy = onde vai o nome (negativo = à esquerda), do lado do mar
  lugares: [
    { nome: 'Lisboa', lon: -9.14, lat: 38.71, dia: 0, dx: -16, dy: 0 },
    { nome: 'Canárias', lon: -16.4, lat: 28.1, dia: 5, dx: -18, dy: 0 },
    { nome: 'Cabo Verde', lon: -24.3, lat: 16.6, dia: 13, dx: -20, dy: -8 },
    { nome: 'Monte Pascoal', lon: -39.42, lat: -16.89, dia: 44, dx: 22, dy: 36 },
  ],
  // a rota (lon, lat): uma curva suave passa por estes pontos. Comece no primeiro lugar e termine no mar, perto do último.
  rota: [[-9.14, 38.71], [-10.3, 36.4], [-13.4, 31.2], [-16.4, 28.1], [-19.4, 23.2], [-24.3, 16.6], [-27.2, 8.5], [-29.6, 0.5], [-32.6, -7.5], [-35.2, -13.4], [-36.3, -16.5]],
  // nomes no mapa: [texto, lon, lat, tamanho, ângulo (radianos), espaçamento, 'mar' ou 'terra']
  nomes: [['MAR OCEANO', -38, 34, 34, -0.05, 14, 'mar'], ['ILHA DE VERA CRUZ', -52, -7, 26, -0.12, 7, 'terra'],
    ['ÁFRICA', 14, 14, 34, 0, 18, 'terra'], ['ESPANHA', -3.5, 39.5, 17, 0, 5, 'terra'], ['PORTUGAL', -7.9, 40.9, 12, -1.45, 2, 'terra']],
  // rosas dos ventos (r = raio; r 0 = só um ponto de onde saem as linhas de rumo; flor = flor-de-lis no norte)
  rosas: [{ lon: -52, lat: 22, r: 104, flor: true }, { lon: -6, lat: 2.5, r: 58 }, { lon: -22, lat: -16, r: 0 }, { lon: -45, lat: 41, r: 0 }],
  baleia: [-14, -12],                    // [lon, lat] da baleia de enfeite, ou null
  // serras: [lon, lat, raio em lon, raio em lat, quantos montes]. Sem este campo, os montes são sorteados pela terra toda.
  serras: [[-5, 31.8, 6, 1.6, 26], [0.5, 42.7, 3.5, 0.6, 8], [-4.5, 40.3, 2.5, 0.6, 6], [-49, -10, 4, 4, 16], [-61, 5, 3, 1.5, 8], [11, 5.5, 2, 2, 7], [-12, 10.5, 2, 1.2, 6]],
  rotuloLinhas: { 0: -52, 23.44: -30 },  // longitude onde escrever o nome do Equador e dos trópicos
};
