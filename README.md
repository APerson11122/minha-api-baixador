# Dance Arena

## Render
- New → Web Service
- Build Command: `npm install`
- Start Command: `npm start`
- Runtime: Node

## Utilização
1. Abre o site no PC e cria uma sala.
2. Abre `/mobile.html` no telemóvel e introduz o código.
3. Ativa a câmara em cada dispositivo e permite o acesso.
4. Mantém a mão direita visível.

## Reconhecimento
Esta versão usa MediaPipe Hands no navegador para localizar a mão e detetar movimentos direcionais básicos. A pontuação atual recompensa movimentos detetados, mas **não é ainda uma comparação sincronizada com a coreografia**. Para isso é necessário criar uma sequência de posições de referência com tempos associados ao vídeo.

A câmara requer HTTPS (o endereço Render já usa HTTPS) ou localhost. O processamento de imagem é feito no dispositivo; o servidor recebe apenas estado de ligação e pontos.

## Nota
O vídeo é incorporado do YouTube e não é descarregado nem redistribuído. O projeto é um protótipo de fãs não oficial.