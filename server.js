const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'links.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
  }
}

async function readLinks() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw || '[]');
}

async function saveLinks(links) {
  await fs.writeFile(DATA_FILE, JSON.stringify(links, null, 2));
}

function cleanLink(input) {
  return {
    id: input.id || crypto.randomUUID(),
    title: String(input.title || '').trim(),
    url: String(input.url || '').trim(),
    description: String(input.description || '').trim(),
    updatedAt: new Date().toISOString()
  };
}

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

app.get('/api/links', async (req, res) => {
  try {
    const links = await readLinks();
    res.json(links);
  } catch (error) {
    res.status(500).json({ error: 'Could not read links.' });
  }
});

app.post('/api/links', async (req, res) => {
  try {
    const link = cleanLink(req.body);

    if (!link.title || !link.url) {
      return res.status(400).json({ error: 'Title and URL are required.' });
    }

    if (!isValidUrl(link.url)) {
      return res.status(400).json({ error: 'URL must start with http:// or https://.' });
    }

    const links = await readLinks();
    links.unshift(link);
    await saveLinks(links);
    res.status(201).json(link);
  } catch (error) {
    res.status(500).json({ error: 'Could not create link.' });
  }
});


app.put('/api/links/reorder', async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    const links = await readLinks();

    if (ids.length !== links.length) {
      return res.status(400).json({ error: 'Reorder request must include every link ID.' });
    }

    const linkMap = new Map(links.map(link => [link.id, link]));
    const reordered = ids.map(id => linkMap.get(id));

    if (reordered.some(link => !link)) {
      return res.status(400).json({ error: 'Reorder request contains an unknown link ID.' });
    }

    await saveLinks(reordered);
    res.json(reordered);
  } catch (error) {
    res.status(500).json({ error: 'Could not reorder links.' });
  }
});

app.put('/api/links/:id', async (req, res) => {
  try {
    const links = await readLinks();
    const index = links.findIndex(link => link.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    const updated = cleanLink({ ...req.body, id: req.params.id });

    if (!updated.title || !updated.url) {
      return res.status(400).json({ error: 'Title and URL are required.' });
    }

    if (!isValidUrl(updated.url)) {
      return res.status(400).json({ error: 'URL must start with http:// or https://.' });
    }

    links[index] = updated;
    await saveLinks(links);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Could not update link.' });
  }
});

app.delete('/api/links/:id', async (req, res) => {
  try {
    const links = await readLinks();
    const filtered = links.filter(link => link.id !== req.params.id);

    if (filtered.length === links.length) {
      return res.status(404).json({ error: 'Link not found.' });
    }

    await saveLinks(filtered);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Could not delete link.' });
  }
});

app.listen(PORT, async () => {
  await ensureDataFile();
  console.log(`Link Library running at http://localhost:${PORT}`);
});
