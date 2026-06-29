# Link Library Site

A small editable link library website using HTML, CSS, JavaScript, Node, Express, and a JSON data file.

## What it does

- Displays saved links with title, URL, and description
- Adds new links through the web form
- Edits existing links
- Deletes links
- Searches saved links
- Stores data in `data/links.json`

## How to run

1. Install Node.js if you do not already have it.
2. Open a terminal in this folder.
3. Run:

```bash
npm install
npm start
```

4. Open:

```text
http://localhost:3000
```

## Main files

```text
server.js              Express server and JSON save/load API
public/index.html      Website structure
public/style.css       Website styling
public/script.js       Front-end add/edit/delete/search logic
data/links.json        Saved link data
```
