# Só a Etiqueta — Separador de Etiquetas ML (RA Labs)

Sistema para o cliente separar a etiqueta de envio do PDF do Mercado Livre:
o PDF vem com etiqueta + DANFE + identificação do produto; o sistema recorta
**só a etiqueta**, ignora o resto e gera um PDF pronto para imprimir
(térmica 10×15 cm, A4 ou só o recorte), 1 etiqueta por página, lote com
vários arquivos. Tudo roda no aparelho (pdf-lib + pdf.js), nenhum arquivo
é enviado para servidor (LGPD).

Recorte calibrado em PDF real: x=3,2% w=31,4% topo=3,2% h=74,5% da página
paisagem, com ajuste fino por sliders na web.

## Web / PWA (celular e PC)
- Produção: https://separador-etiquetas-ml-eight.vercel.app
- Responsivo mobile-first, instalável (manifest + service worker, funciona
  offline depois da primeira abertura), botão "Instalar app no celular",
  compartilhar/imprimir pelo celular via Web Share API.
- Arquivos: `index.html`, `manifest.json`, `sw.js`, `icons/`.

## App Android (Expo)
- Código em `mobile/` (Expo SDK 53, React Native): escolher PDF(s),
  separar só a etiqueta, compartilhar/salvar e imprimir — tudo offline.
- APK via EAS: `cd mobile && eas build -p android --profile preview`
  (perfil preview já configurado para APK em `mobile/eas.json`).
- Pacote: `br.com.renanaugusto.soaetiqueta`, versão 1.0.1 (versionCode 2).

RA Labs — atendimento online para todo o Brasil.

---

**Desenvolvido por RA Labs — todos os direitos reservados.**  
WhatsApp comercial: +55 11 93516-5951 · Site: https://renanaugusto.com.br
