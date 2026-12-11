/* =====================================================================
   CASA DIFORTI — configurazione runtime
   Personalizza qui link download, repository e API server.
   ===================================================================== */
window.DIFORTI_ENV = {
  /* Base del server Node (proxy Tuya, discovery Shelly). Vuoto = stessa origine */
  apiBase: '',
  owner: 'Diforti Giuseppe',
  phone: '3791990551',
  email: 'diforti@hotmail.it',
  city: 'Orzinuovi (BS)',
  repoUrl: 'https://github.com/diforti1967-tech/diforti-smart-home',
  releasesUrl: 'https://github.com/diforti1967-tech/diforti-smart-home/releases/latest',
  /* Archivio ZIP dell'intero repository generato da GitHub (sempre disponibile) */
  archiveUrl: 'https://codeload.github.com/diforti1967-tech/diforti-smart-home/zip/refs/heads/main',
  downloadsPage: 'https://github.com/diforti1967-tech/diforti-smart-home/tree/main/downloads',
  /* Elenco mostrato nella vista Download se il server non risponde */
  downloadBase: './downloads/',
  downloadFiles: [
    {
      file: 'diforti-smart-home.zip', name: 'diforti-smart-home.zip',
      meta: 'Progetto completo: app + server + Docker + manuali + VS Code', icon: '⭳',
      url: 'https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-smart-home.zip'
    },
    {
      file: 'diforti-docker-dockge.zip', name: 'diforti-docker-dockge.zip',
      meta: 'Container e stack Dockge pronti da installare', icon: '⬢',
      url: 'https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-docker-dockge.zip'
    },
    {
      file: 'diforti-manuali.zip', name: 'diforti-manuali.zip',
      meta: 'Tutti i manuali e i tutorial in Markdown', icon: '📘',
      url: 'https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-manuali.zip'
    }
  ]
};
