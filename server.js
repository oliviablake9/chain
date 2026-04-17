const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const frontendBuildPath = path.join(__dirname, 'chain-iq-frontend', 'build');

app.use(express.static(frontendBuildPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(frontendBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Unified server running at http://localhost:${PORT}`);
  console.log('Front-end: http://localhost:' + PORT + '/');
  console.log('CRM admin: http://localhost:' + PORT + '/admin');
});
