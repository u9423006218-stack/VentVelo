# VentVelo – Velosipēdu serviss, izbraukuma buss un veikals Ventspilī

VentVelo ir mūsdienīga velosipēdu un e-skrejriteņu servisa, velosalonu un detaļu tirdzniecības platforma ar reģionālu izbraukuma servisa busiņu Kurzemē (Ventspils, Usma, Talsi).

## 🚀 Kā publicēt vietni GitHub Pages (Deploy to GitHub Pages)

Šī lietotne ir būvēta ar React un Vite. Lai tā darbotos vietnē `https://<lietotājvārds>.github.io/VentVelo/`, GitHub ir jāpalaiž automātiskā kompilācija:

1. Savā GitHub repozitorijā **VentVelo** augšējā joslā atveriet **Settings** (Iestatījumi).
2. Kreisajā sānu izvēlnē noklikšķiniet uz **Pages**.
3. Sadaļā **Build and deployment**:
   - Pie **Source** nolaižamajā sarakstā izvēlieties **GitHub Actions** (nevis *Deploy from a branch*).
4. Tiklīdz tas ir izdarīts, iestrādātā `.github/workflows/deploy.yml` darba plūsma automātiski nokompilēs React lietotni un nopublicēs gatavo mājaslapu.

---

## 🛠 Tehnoloģijas

- **React 19** ar TypeScript
- **Vite** ar Tailwind CSS v4
- **Lucide Icons**
- **Mobile Van Fleet** reģionālā loģistika
- **Tiešsaistes velogaraža** un remonta gaitas izsekošana
- **Maksājumu vārteja** ar vairāku valūtu (EUR, USD, GBP, SEK) atbalstu un garantiju sertifikātiem

## 🔄 Automātiskā B.A.P. (Fix) cenu un produktu sinhronizācija reizi 24 stundās

Katalogs ietver B.A.P. (`bap_2.txt`) velosipēdus (`src/data/bapCatalog.json`), kuru cenas tiek aprēķinātas kā `ret_price × 1.21` (ar 21% PVN). Darba plūsma `.github/workflows/sync-bap.yml` katru dienu plkst. `03:00 UTC` automātiski atjauno cenas, atlikumus un (izmantojot `bap_2.txt`) arī jaunus produktus, pēc kā pārbūvē un nopublicē vietni GitHub Pages.

### Kā pieslēgt GitHub Secrets (izvēlies vienu no diviem B.A.P. piedāvātajiem variantiem):

1. **A variants — Ikdienas `bap_2.txt` fails caur FTP/SFTP (ieteicams GitHub Pages, jo neprasa fiksētu GitHub servera IP):**
   - Atļaujiet savā FTP/SFTP serverī B.A.P. IP adresi **`195.13.164.202`**, lai Fix katru nakti varētu augšupielādēt `bap_2.txt`.
   - GitHub repozitorijā **Settings → Secrets and variables → Actions** pievienojiet:
     - `BAP_FTP_URL` (piem., `sftp://jusu-serveris.lv/bap/bap_2.txt` vai `ftp://...`)
     - `BAP_FTP_USER` un `BAP_FTP_PASS`
   - Šis variants automātiski atjauno gan cenas un atlikumus, gan pievieno **pavisam jaunus velosipēdus**, kas parādās `bap_2.txt`.

2. **B variants — BAO tiešais XML API (`https://orders.bap.lv:8448/api/q`):**
   - Prasība no B.A.P. IT: nepieciešams fiksētas IP adreses serveris/proxy (piem., mazs VPS), kura IP nododat Fix, un saņemtais `custno` + `API KEY`.
   - GitHub Secrets pievienojiet `BAO_CUSTNO`, `BAO_APIKEY` (un `BAO_API_URL`, ja pieprasījumi iet caur Jūsu statiskās IP proxy).

### Manuāla atjaunošana lokāli:
```bash
npm run sync:bap -- --file="ceļš/uz/bap_2.txt"
```

---

## 💻 Vietējā palaišana (Local Development)

```bash
npm install
npm run dev
```

Vietne būs pieejama adresē `http://localhost:3000`.
