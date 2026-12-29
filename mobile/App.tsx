import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { PDFDocument } from 'pdf-lib';

// Recorte calibrado no PDF real do Mercado Livre (etiqueta à esquerda da página paisagem)
const CROP = { x: 0.032, w: 0.314, y: 0.032, h: 0.745 };
const THERMAL = { width: 283.46, height: 425.2 }; // 10 x 15 cm em pontos

function base64ToBytes(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = chars.indexOf(clean[i]);
    const b = chars.indexOf(clean[i + 1]);
    const c = clean[i + 2] === '=' ? 0 : chars.indexOf(clean[i + 2]);
    const d = clean[i + 3] === '=' ? 0 : chars.indexOf(clean[i + 3]);
    out[o++] = (a << 2) | (b >> 4);
    if (clean[i + 2] !== '=') out[o++] = ((b & 15) << 4) | (c >> 2);
    if (clean[i + 3] !== '=') out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

function bytesToBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += chars[a >> 2] + chars[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? chars[((b & 15) << 2) | (c >> 6)] : '=';
    out += i + 2 < bytes.length ? chars[c & 63] : '=';
  }
  return out;
}

async function separarEtiquetas(uris: string[]): Promise<{ uri: string; count: number }> {
  const out = await PDFDocument.create();
  let count = 0;
  for (const uri of uris) {
    const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    const src = await PDFDocument.load(base64ToBytes(b64));
    const indices = src.getPageIndices().filter((i) => {
      const { width, height } = src.getPage(i).getSize();
      return width > height; // páginas paisagem = etiqueta + DANFE + produto
    });
    for (const i of indices.length ? indices : [0]) {
      const { width: W, height: H } = src.getPage(i).getSize();
      const box = { x: W * CROP.x, y: H * (1 - CROP.y - CROP.h), width: W * CROP.w, height: H * CROP.h };
      const tmp = await PDFDocument.create();
      const [cp] = await tmp.copyPages(src, [i]);
      cp.translateContent(-box.x, -box.y);
      cp.setCropBox(0, 0, box.width, box.height);
      cp.setMediaBox(0, 0, box.width, box.height);
      tmp.addPage(cp);
      const [emb] = await out.embedPdf(await tmp.save());
      const page = out.addPage([THERMAL.width, THERMAL.height]);
      const s = Math.min(THERMAL.width / box.width, THERMAL.height / box.height);
      page.drawPage(emb, {
        x: (THERMAL.width - box.width * s) / 2,
        y: (THERMAL.height - box.height * s) / 2,
        width: box.width * s,
        height: box.height * s,
      });
      count++;
    }
  }
  const dest = `${FileSystem.cacheDirectory}etiquetas-separadas.pdf`;
  await FileSystem.writeAsStringAsync(dest, bytesToBase64(await out.save()), {
    encoding: FileSystem.EncodingType.Base64,
  });
  return { uri: dest, count };
}

export default function App() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Escolha o PDF de envio do Mercado Livre. O app recorta só a etiqueta, sem DANFE, pronto para a térmica 10×15.');
  const [resultUri, setResultUri] = useState<string | null>(null);

  async function escolher() {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets.length) return;
      setBusy(true);
      setStatus('Separando etiqueta(s)…');
      const { uri, count } = await separarEtiquetas(picked.assets.map((a) => a.uri));
      setResultUri(uri);
      setStatus(`✅ ${count} etiqueta(s) separada(s), 1 por página 10×15 cm.`);
    } catch (e: any) {
      setStatus(`Erro: ${e?.message ?? e}`);
    } finally {
      setBusy(false);
    }
  }

  async function compartilhar() {
    if (!resultUri) return;
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(resultUri, { mimeType: 'application/pdf', dialogTitle: 'Só a Etiqueta' });
    } else {
      Alert.alert('Compartilhamento indisponível neste aparelho');
    }
  }

  async function imprimir() {
    if (!resultUri) return;
    await Print.printAsync({ uri: resultUri });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <StatusBar style="light" />
      <Image source={require('./assets/icon.png')} style={styles.raLogo} accessibilityLabel="RA Labs" />
      <Text style={styles.title}>Só a <Text style={styles.accent}>Etiqueta</Text></Text>
      <Text style={styles.sub}>Separador de etiquetas do Mercado Livre — RA Labs. Tudo no celular, nenhum arquivo sai do aparelho.</Text>
      <Pressable style={styles.drop} onPress={escolher} disabled={busy}>
        <Text style={styles.dropText}>📄 Toque para escolher o PDF</Text>
        <Text style={styles.dropSub}>Pode escolher vários de uma vez (lote)</Text>
      </Pressable>
      {busy && <ActivityIndicator color="#22d3ee" size="large" style={{ marginTop: 20 }} />}
      <Text style={styles.status}>{status}</Text>
      {resultUri && !busy && (
        <View>
          <Pressable style={styles.btn} onPress={compartilhar}><Text style={styles.btnText}>📤 Compartilhar / salvar PDF</Text></Pressable>
          <Pressable style={[styles.btn, styles.btnSec]} onPress={imprimir}><Text style={styles.btnTextSec}>🖨️ Imprimir</Text></Pressable>
        </View>
      )}
      <Text style={styles.footer}>Dica: na térmica, papel 10×15 cm e escala 100%.</Text>
      <Text style={styles.footerBrand}>Desenvolvido por RA Labs — todos os direitos reservados.</Text>
      <Text style={styles.footerLink} onPress={() => Linking.openURL('https://wa.me/5511935165951')}>WhatsApp comercial: +55 11 93516-5951</Text>
      <Text style={styles.footerLink} onPress={() => Linking.openURL('https://renanaugusto.com.br')}>renanaugusto.com.br</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#071527', padding: 22, paddingTop: 56 },
  title: { color: '#eaf6ff', fontSize: 36, fontWeight: '800' },
  accent: { color: '#22d3ee' },
  sub: { color: '#b9d4e8', fontSize: 16, lineHeight: 23, marginVertical: 12 },
  drop: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#22d3ee', borderRadius: 18, backgroundColor: '#0b2138', padding: 36, alignItems: 'center', marginTop: 10 },
  dropText: { color: '#eaf6ff', fontSize: 19, fontWeight: '700', textAlign: 'center' },
  dropSub: { color: '#8fb3cc', marginTop: 6, textAlign: 'center' },
  status: { color: '#b9d4e8', fontSize: 16, lineHeight: 23, marginTop: 22 },
  btn: { backgroundColor: '#22d3ee', borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 14 },
  btnText: { color: '#04202e', fontSize: 17, fontWeight: '800' },
  btnSec: { backgroundColor: '#12365a' },
  btnTextSec: { color: '#eaf6ff', fontSize: 17, fontWeight: '800' },
  footer: { color: '#8fb3cc', marginTop: 28, fontSize: 13 },
  raLogo: { width: 84, height: 84, borderRadius: 18, marginBottom: 12 },
  footerBrand: { color: '#eaf6ff', marginTop: 26, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  footerLink: { color: '#22d3ee', marginTop: 6, fontSize: 14, textAlign: 'center' },
});
