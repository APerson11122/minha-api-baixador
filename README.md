# Dance Arena v2
Render Web Service:
- Build: `npm install`
- Start: `npm start`

PC: abre `/`, cria sala e controla o início.
Telemóvel: abre `/mobile.html`, introduz o código e escolhe jogar ou assistir.

O anfitrião pode adicionar links do YouTube, escolher mirror e definir a lista de integrantes separadas por vírgulas. O vídeo fica bloqueado até ao início autorizado pelo anfitrião e a contagem decrescente 3-2-1.

Limitações honestas:
- A lista de integrantes é fornecida pelo anfitrião; não é extraída automaticamente do vídeo.
- O MediaPipe deteta a mão e movimentos direcionais básicos, mas ainda não avalia a correspondência temporal com uma coreografia.
- O espelhamento é aplicado à área do vídeo incorporado; a experiência e os controlos do YouTube podem variar.
- A reprodução pode ser bloqueada pelas definições do navegador ou pelo próprio vídeo.
- Para reconhecimento coreográfico real, é necessário gerar/anotar uma sequência de movimentos de referência por tempo e comparar com o tracking.
