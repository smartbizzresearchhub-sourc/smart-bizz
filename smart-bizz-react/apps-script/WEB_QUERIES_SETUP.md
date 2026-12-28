# Show website enquiries in the Operations Portal ("Web Queries")

When someone sends the **Contact** form on the website, the enquiry is saved to
Firebase (the website's `/admin` page) **and** sent to the Operations Portal
(Google Apps Script). The portal needs the small additions below so it can
accept the enquiry and show it on a new **Web Queries** page.

Until these steps are done, enquiries still reach Firebase; the portal simply
ignores them.

You will edit two files in the Apps Script project
(script.google.com → your *Operations Portal* project):

- **The server file** (usually `Code.gs`): the one containing `function handle(req)`.
- **The page file** (usually `Index.html`): the one containing `var PAGES = {`.

> The page file also holds a demo copy of the server code (`function SBCore(`).
> If `function handle(req)` appears in **both** files, make the server changes
> (Part A) in both places. That keeps demo mode working too.

Use **Ctrl + F** in the Apps Script editor to find each line.

---

## Part A: server file (`Code.gs`)

### A1. Add a place to store queries

Find:

```js
seq: {}, teams: [], employees: [], clients: [], works: [], bills: [], files: [], log: [] };
```

Replace with:

```js
seq: {}, teams: [], employees: [], clients: [], works: [], bills: [], files: [], log: [], queries: [] };
```

Then find:

```js
['teams', 'employees', 'clients', 'works', 'bills', 'files', 'log'].forEach(
```

Replace with:

```js
['teams', 'employees', 'clients', 'works', 'bills', 'files', 'log', 'queries'].forEach(
```

### A2. Let the founder see queries

Find:

```js
out.log = d.log.slice(0, 200);
```

Replace with:

```js
out.log = d.log.slice(0, 200); out.queries = d.queries;
```

### A3. Add the code that receives website enquiries

Find this line:

```js
  var ACTIONS = {
```

and paste the following **just above it**:

```js
  // ----- Website enquiries ("Web Queries") -----
  var QUERY_STATUSES = ['New', 'Contacted', 'Converted', 'Closed'];
  function webQuery(p) {
    if (str(p.website_url)) return { ok: true }; // filled only by spam bots
    var q = {
      name: reqd(p.name, 'Name').slice(0, 200),
      email: reqd(p.email, 'Email').slice(0, 200),
      phone: reqd(p.phone, 'Phone').slice(0, 40),
      organisation: str(p.organisation).slice(0, 200),
      interest: str(p.interest).slice(0, 100),
      message: reqd(p.message, 'Message').slice(0, 5000),
      source: str(p.source).slice(0, 100) || 'Website',
      page: str(p.page).slice(0, 300)
    };
    if (q.email.indexOf('@') < 1) fail('Email is not valid.');
    // Simple spam limits: 60 enquiries an hour in total, 5 an hour per e-mail address.
    var allKey = 'wq_all', all = parseInt(A.cacheGet(allKey) || '0', 10);
    if (all >= 60) fail('Too many enquiries right now. Please try again later.');
    var mineKey = 'wq_' + q.email.toLowerCase(), mine = parseInt(A.cacheGet(mineKey) || '0', 10);
    if (mine >= 5) fail('You have already sent several enquiries. We will get back to you soon.');
    A.cachePut(allKey, String(all + 1), 3600);
    A.cachePut(mineKey, String(mine + 1), 3600);
    return A.withLock(function () {
      var d = loadData();
      q.id = A.randomId();
      q.code = 'Q-' + pad(nextSeq(d, 'query'), 4);
      q.status = 'New';
      q.notes = '';
      q.receivedAt = stamp();
      d.queries.unshift(q);
      if (d.queries.length > 2000) d.queries.length = 2000;
      addLog(d, { name: 'Website', role: '' }, 'Web query received', q.code + ' - ' + q.name + (q.interest ? ' (' + q.interest + ')' : ''));
      A.writeData(d);
      return { ok: true, code: q.code };
    });
  }

```

### A4. Add the actions for updating and deleting a query

Find:

```js
  var ACTIONS = {
```

Replace with:

```js
  var ACTIONS = {
    setQueryStatus: function (d, s, p) {
      founderOnly(s);
      var q = byId(d.queries, str(p.id));
      if (!q) fail('Query not found.');
      var st = str(p.status);
      if (QUERY_STATUSES.indexOf(st) < 0) fail('Unknown status.');
      q.status = st;
      if (p.notes != null) q.notes = str(p.notes).slice(0, 2000);
      q.updatedAt = stamp();
      addLog(d, s, 'Web query updated', q.code + ' - ' + q.name + ' -> ' + st);
      return q.id;
    },
    deleteQuery: function (d, s, p) {
      founderOnly(s);
      var i = idx(d.queries, str(p.id));
      if (i < 0) fail('Query not found.');
      var q = d.queries.splice(i, 1)[0];
      addLog(d, s, 'Web query deleted', q.code + ' - ' + q.name);
    },
```

### A5. Allow the website to send enquiries without logging in

Find:

```js
      if (a === 'ping') return { ok: true, storage: A.mode, time: stamp() };
```

Replace with:

```js
      if (a === 'ping') return { ok: true, storage: A.mode, time: stamp() };
      if (a === 'webQuery') return webQuery(req.payload || {});
```

---

## Part B: page file (`Index.html`)

### B1. Add the page

Find:

```js
  dashboard: { t: 'Dashboard', ic: '◧' },
```

Replace with:

```js
  dashboard: { t: 'Dashboard', ic: '◧' },
  queries: { t: 'Web Queries', ic: '✉', fo: 1 },
```

### B2. Add it to the founder's menu, with a count of new queries

Find:

```js
groups = f ? [['Work', ['dashboard', 'works', 'clients', 'library']]
```

Replace with:

```js
groups = f ? [['Work', ['dashboard', 'queries', 'works', 'clients', 'library']]
```

Then find:

```js
      if (k === 'collection') {
```

and paste this line **just above it**:

```js
      if (k === 'queries') { var nq = (S.data.queries || []).filter(function (q) { return q.status === 'New'; }).length; if (nq) cnt = '<span class="cnt">' + nq + '<\/span>'; }
```

### B3. Add the page itself

Find this line:

```js
var ACT = {
```

and paste the following **just above it**:

```js
VIEWS.queries = function () {
  var all = S.data.queries || [], st = S.f.qstatus || '';
  var rows = all.filter(function (q) {
    return (!st || q.status === st) && matches(S.f.queries, [q.code, q.name, q.email, q.phone, q.organisation, q.interest, q.message, q.notes]);
  });
  var count = function (s) { return all.filter(function (q) { return q.status === s; }).length; };
  var h = '<div class="kpis">' +
    '<div class="card kpi r"><div class="l">New<\/div><div class="v">' + count('New') + '<\/div><div class="s">not answered yet<\/div><\/div>' +
    '<div class="card kpi y"><div class="l">Contacted<\/div><div class="v">' + count('Contacted') + '<\/div><\/div>' +
    '<div class="card kpi g"><div class="l">Converted<\/div><div class="v">' + count('Converted') + '<\/div><\/div>' +
    '<div class="card kpi"><div class="l">Closed<\/div><div class="v">' + count('Closed') + '<\/div><\/div><\/div>';
  h += '<div class="toolbar">' + searchBox('queries', 'Search name, e-mail, phone, message…') +
    filterSel('qstatus', [['', 'All statuses'], ['New', 'New'], ['Contacted', 'Contacted'], ['Converted', 'Converted'], ['Closed', 'Closed']]) +
    '<div class="sp"><\/div><button class="btn ghost" data-act="csvQueries">⬇ Excel (CSV)<\/button><\/div>';
  var badge = function (s) { return '<span class="badge ' + ({ New: 'b-red', Contacted: 'b-amber', Converted: 'b-green', Closed: 'b-grey' }[s] || 'b-grey') + '">' + esc(s) + '<\/span>'; };
  var when = function (iso) { var t = new Date(iso); return t.toLocaleDateString('en-IN') + '<div class="small">' + t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + '<\/div>'; };
  h += '<div class="card">' + table([
    { h: 'Received', c: 'nowrap', f: function (q) { return when(q.receivedAt) + '<span class="code">' + esc(q.code) + '<\/span>'; } },
    { h: 'From', f: function (q) { return '<b>' + esc(q.name) + '<\/b>' + (q.organisation ? '<div class="small">' + esc(q.organisation) + '<\/div>' : ''); } },
    { h: 'Contact', f: function (q) { return '<a href="mailto:' + esc(q.email) + '">' + esc(q.email) + '<\/a><div class="small"><a href="tel:' + esc(q.phone) + '">' + esc(q.phone) + '<\/a><\/div>'; } },
    { h: 'Interest', f: function (q) { return esc(q.interest || '—'); } },
    { h: 'Message', f: function (q) { return '<div style="max-width:360px;white-space:pre-wrap">' + esc(q.message) + '<\/div>' + (q.notes ? '<div class="small"><b>Note:<\/b> ' + esc(q.notes) + '<\/div>' : ''); } },
    { h: 'Status', f: function (q) { return badge(q.status); } },
    { h: '', c: 'acts', f: function (q) { return '<button class="btn ghost sm" data-act="editQuery" data-id="' + q.id + '">Update<\/button> <button class="icon-btn" data-act="delQuery" data-id="' + q.id + '" title="Delete">🗑<\/button>'; } }
  ], rows, { empty: all.length ? 'No queries match this search.' : 'No website queries yet. Enquiries sent from the website Contact form appear here.' }) + '<\/div>';
  return h;
};
ACT_EXTRA.editQuery = function (id) {
  var q = byId(S.data.queries, id);
  modal('Update ' + q.code + ' - ' + q.name,
    field('Status', sel('status', ['New', 'Contacted', 'Converted', 'Closed'].map(function (s) { return opt(s, s, q.status === s); }).join('')), 1) +
    field('Notes (only you see these)', txt('notes', q.notes)),
    function (data) { return call('setQueryStatus', { id: id, status: data.status, notes: data.notes }).then(function () { return 'Query updated'; }); },
    { sm: 1 });
};
ACT_EXTRA.delQuery = function (id) {
  var q = byId(S.data.queries, id);
  confirmBox('Delete query', 'Delete query <b>' + esc(q.code) + '<\/b> from <b>' + esc(q.name) + '<\/b>?', 'Delete', function () {
    return call('deleteQuery', { id: id }).then(function () { return 'Query deleted'; });
  });
};
ACT_EXTRA.csvQueries = function () {
  csv('Web_Queries', ['Code', 'Received', 'Name', 'Organisation', 'E-mail', 'Phone', 'Interest', 'Message', 'Status', 'Notes', 'Page'],
    (S.data.queries || []).map(function (q) { return [q.code, new Date(q.receivedAt).toLocaleString('en-IN'), q.name, q.organisation, q.email, q.phone, q.interest, q.message, q.status, q.notes, q.page]; }));
};

```

---

## Part C: publish the new version (important)

The website sends enquiries to the **existing** web app link, so update that
deployment instead of creating a new one:

1. Click **Save** (💾) on both files.
2. Click **Deploy → Manage deployments**.
3. Click the **✏️ pencil** next to the current deployment.
4. Under **Version**, choose **New version**, then click **Deploy**.

The link ending in `…/exec` stays the same, so nothing on the website needs
to change.

## Part D: test it

1. Open the website, go to **Contact**, and send a test enquiry.
2. Log in to the Operations Portal as the founder. **Web Queries** appears in
   the menu under *Work*, with a red count of new queries.
3. Click **Update** to mark it *Contacted*, *Converted* or *Closed* and add notes.
4. Delete the test query with 🗑.

If the query does not appear, open the website, press **F12 → Console**, send
the form again, and look for a line starting with
`[Smart Bizz] Saving to the portal failed:`. The text after it says what went wrong.
