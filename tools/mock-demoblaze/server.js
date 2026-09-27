/**
 * Local mock of demoblaze.com used ONLY to validate this test framework's mechanics
 * (dialog handling, POM wiring, waits, cart isolation) without hammering the public
 * demo site. It reproduces demoblaze's element ids/classes, its native alert() messages,
 * and its async XHR-driven rendering.
 *
 * It does NOT prove the real site's selectors are unchanged — only the CI run against
 * the live site can do that.
 */
const http = require('node:http');

const PHONES = [
  ['Samsung galaxy s6', 360],
  ['Nokia lumia 1520', 820],
  ['Nexus 6', 650],
  ['Samsung galaxy s7', 800],
  ['Iphone 6 32gb', 790],
  ['Sony xperia z5', 320],
  ['HTC One M9', 700],
];
const LAPTOPS = [
  ['Sony vaio i5', 790],
  ['Sony vaio i7', 790],
  ['MacBook air', 700],
  ['Dell i7 8gb', 700],
  ['2017 Dell 15.6 Inch', 700],
  ['MacBook Pro', 1100],
];
const MONITORS = [
  ['Apple monitor 24', 400],
  ['ASUS Full HD', 230],
];

const ALL = [...PHONES, ...LAPTOPS, ...MONITORS].map(([title, price], i) => ({
  id: i + 1,
  title,
  price,
  cat: i < PHONES.length ? 'phone' : i < PHONES.length + LAPTOPS.length ? 'notebook' : 'monitor',
}));

const users = new Map(); // username -> password
const carts = new Map(); // token -> [{id,title,price}]

const cartFor = (token) => {
  const key = token || 'ANONYMOUS_SHARED_BUCKET';
  if (!carts.has(key)) carts.set(key, []);
  return carts.get(key);
};

const json = (res, body, status = 200) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};
const html = (res, body) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
};

const NAV = `
<nav class="navbar navbar-expand-lg">
  <a class="navbar-brand" href="index.html">PRODUCT STORE</a>
  <div id="navbarExample">
    <ul class="navbar-nav">
      <li class="nav-item"><a class="nav-link" href="index.html">Home</a></li>
      <li class="nav-item"><a class="nav-link" href="#" id="login2">Log in</a></li>
      <li class="nav-item"><a class="nav-link" href="#" id="signin2">Sign up</a></li>
      <li class="nav-item"><a class="nav-link" href="#" id="logout2" style="display:none">Log out</a></li>
      <li class="nav-item"><a class="nav-link" href="cart.html" id="cartur">Cart</a></li>
      <li class="nav-item"><a class="nav-link" href="#" id="nameofuser" style="display:none"></a></li>
    </ul>
  </div>
</nav>`;

const MODALS = `
<div id="signInModal" style="display:none">
  <div class="modal-content">
    <h4>Sign up</h4>
    <label>Username</label><input type="text" id="sign-username">
    <label>Password</label><input type="password" id="sign-password">
    <div class="modal-footer">
      <button type="button" onclick="doSignup()">Sign up</button>
    </div>
  </div>
</div>
<div id="logInModal" style="display:none">
  <div class="modal-content">
    <h4>Log in</h4>
    <label>Username</label><input type="text" id="loginusername">
    <label>Password</label><input type="password" id="loginpassword">
    <div class="modal-footer">
      <button type="button" onclick="doLogin()">Log in</button>
    </div>
  </div>
</div>`;

const AUTH_JS = `
function post(url, body) {
  return fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)}).then(r=>r.json());
}
// Modals behave like Bootstrap's, including the part that bites: closing one starts a
// fade transition, and a show() requested while that transition is still running is
// silently ignored. The real site hides the signup modal right after a successful signup
// while an alert() is blocking the JS thread, so a test that accepts the alert and
// immediately reopens the modal lands inside that window and the modal never reappears.
// Reproduced here so the hermetic suite covers it — an earlier version of this mock
// opened and closed modals instantly and therefore missed the bug entirely.
let modalTransitioning = false;
function show(id){
  if (modalTransitioning) return;
  const el = document.getElementById(id);
  el.style.display='block';
  el.setAttribute('aria-hidden','false');
}
function hide(id){
  const el = document.getElementById(id);
  el.style.display='none';
  el.setAttribute('aria-hidden','true');
  modalTransitioning = true;
  setTimeout(() => { modalTransitioning = false; }, 400);
}
document.getElementById('signin2').onclick = () => show('signInModal');
document.getElementById('login2').onclick = () => show('logInModal');
document.getElementById('logout2').onclick = () => { localStorage.removeItem('user'); location.href='index.html'; };

async function doSignup(){
  const u = document.getElementById('sign-username').value;
  const p = document.getElementById('sign-password').value;
  if(!u || !p){ alert('Please fill out Username and Password.'); return; }
  const r = await post('/signup', {username:u, password:p});
  if(r.errorMessage){ alert(r.errorMessage); } else { alert('Sign up successful.'); hide('signInModal'); }
}
async function doLogin(){
  const u = document.getElementById('loginusername').value;
  const p = document.getElementById('loginpassword').value;
  if(!u || !p){ alert('Please fill out Username and Password.'); return; }
  const r = await post('/login', {username:u, password:p});
  if(r.errorMessage){ alert(r.errorMessage); return; }
  localStorage.setItem('user', r.token);
  hide('logInModal');
  renderAuth();
}
function renderAuth(){
  const t = localStorage.getItem('user');
  if(t){
    const name = atob(t);
    const el = document.getElementById('nameofuser');
    el.textContent = 'Welcome ' + name;
    el.style.display = 'block';
    document.getElementById('logout2').style.display = 'block';
    hide('login2'); hide('signin2');
  }
}
renderAuth();`;

function homePage() {
  return html_page(
    `
  <div class="row">
    <div class="col-md-3">
      <div class="list-group">
        <a class="list-group-item active">CATEGORIES</a>
        <a href="#" class="list-group-item" id="itemc" onclick="byCat('phone')">Phones</a>
        <a href="#" class="list-group-item" id="itemc" onclick="byCat('notebook')">Laptops</a>
        <a href="#" class="list-group-item" id="itemc" onclick="byCat('monitor')">Monitors</a>
      </div>
    </div>
    <div class="col-md-9"><div class="row" id="tbodyid"></div></div>
  </div>`,
    `
  ${AUTH_JS}
  function renderCards(items){
    document.getElementById('tbodyid').innerHTML = items.map(p => \`
      <div class="col-lg-4 col-md-6 mb-4">
        <div class="card h-100">
          <a href="prod.html?idp_=\${p.id}"><img class="card-img-top" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></a>
          <div class="card-block">
            <h4 class="card-title"><a href="prod.html?idp_=\${p.id}" class="hrefch">\${p.title}</a></h4>
            <h5>$\${p.price}</h5>
          </div>
        </div>
      </div>\`).join('');
  }
  async function byCat(cat){
    // Deliberately slow, like the real site: the old cards stay in the DOM meanwhile.
    const r = await post('/bycat', {cat});
    await new Promise(res => setTimeout(res, 250));
    renderCards(r.Items);
  }
  (async () => {
    const r = await fetch('/entries').then(x=>x.json());
    await new Promise(res => setTimeout(res, 120));
    renderCards(r.Items.slice(0,9));
  })();`,
  );
}

function prodPage(id) {
  const p = ALL.find((x) => x.id === Number(id)) ?? ALL[0];
  return html_page(
    `
  <div class="row">
    <div class="col-sm-6"><div class="item"><img class="d-block" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></div></div>
    <div class="col-sm-6">
      <h2 class="name">${p.title}</h2>
      <h3 class="price-container">$${p.price} <span>*includes tax</span></h3>
      <p>Product description</p>
      <a href="#" class="btn btn-success btn-lg" onclick="addToCart(${p.id})">Add to cart</a>
    </div>
  </div>`,
    `
  ${AUTH_JS}
  async function addToCart(id){
    await post('/addtocart', {token: localStorage.getItem('user'), id});
    alert('Product added.');
  }`,
  );
}

function cartPage() {
  return html_page(
    `
  <div class="col-lg-8">
    <table class="table table-bordered table-hover">
      <thead><tr><th>Pic</th><th>Title</th><th>Price</th><th>x</th></tr></thead>
      <tbody id="tbodyid"></tbody>
    </table>
    <h2>Total <span id="totalp"></span></h2>
    <button type="button" onclick="openOrder()">Place Order</button>
  </div>
  <div id="orderModal" style="display:none">
    <div class="modal-content">
      <h4>Place order</h4>
      <label>Total: <span id="totalm"></span></label>
      <input type="text" id="name" placeholder="Name">
      <input type="text" id="country" placeholder="Country">
      <input type="text" id="city" placeholder="City">
      <input type="text" id="card" placeholder="Credit card">
      <input type="text" id="month" placeholder="Month">
      <input type="text" id="year" placeholder="Year">
      <div class="modal-footer"><button type="button" onclick="purchaseOrder()">Purchase</button></div>
    </div>
  </div>`,
    `
  ${AUTH_JS}
  let total = 0;
  async function loadCart(){
    const r = await post('/viewcart', {token: localStorage.getItem('user')});
    await new Promise(res => setTimeout(res, 200));
    total = r.Items.reduce((a,b)=>a+b.price, 0);
    document.getElementById('tbodyid').innerHTML = r.Items.map((p,i)=>\`
      <tr class="success">
        <td><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></td>
        <td>\${p.title}</td>
        <td>\${p.price}</td>
        <td><a href="#" onclick="deleteItem(\${i})">Delete</a></td>
      </tr>\`).join('');
    document.getElementById('totalp').textContent = total;
  }
  async function deleteItem(index){
    await post('/deleteitem', {token: localStorage.getItem('user'), index});
    await loadCart();
  }
  function openOrder(){ document.getElementById('totalm').textContent = 'Total: ' + total; document.getElementById('orderModal').style.display='block'; }
  function purchaseOrder(){
    const name = document.getElementById('name').value;
    const card = document.getElementById('card').value;
    if(!name || !card){ alert('Please fill out Name and Creditcard.'); return; }
    const id = Math.floor(Math.random()*1000000);
    document.getElementById('orderModal').style.display='none';
    const d = document.createElement('div');
    d.className = 'sweet-alert';
    d.innerHTML = '<h2>Thank you for your purchase!</h2><p>Id: ' + id +
      '<br>Amount: ' + total + ' USD<br>Card number: ' + card +
      '<br>Name: ' + name + '</p><button type="button" onclick="this.closest(\\'.sweet-alert\\').remove()">OK</button>';
    document.body.appendChild(d);
  }
  loadCart();`,
  );
}

function html_page(body, script) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>STORE</title></head>
<body>${NAV}<div class="container">${body}</div>${MODALS}<script>${script}</script></body></html>`;
}

const readBody = (req) =>
  new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data ? JSON.parse(data) : {}));
  });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;

  if (req.method === 'GET') {
    if (path === '/' || path === '/index.html') return homePage() && html(res, homePage());
    if (path === '/prod.html') return html(res, prodPage(url.searchParams.get('idp_')));
    if (path === '/cart.html') return html(res, cartPage());
    if (path === '/entries') return json(res, { Items: ALL });
    return json(res, { error: 'not found' }, 404);
  }

  const body = await readBody(req);

  switch (path) {
    case '/signup':
      if (users.has(body.username)) return json(res, { errorMessage: 'This user already exist.' });
      users.set(body.username, body.password);
      return json(res, {});
    case '/login':
      if (!users.has(body.username)) return json(res, { errorMessage: 'User does not exist.' });
      if (users.get(body.username) !== body.password)
        return json(res, { errorMessage: 'Wrong password.' });
      return json(res, { token: Buffer.from(body.username).toString('base64') });
    case '/bycat':
      return json(res, { Items: ALL.filter((p) => p.cat === body.cat) });
    case '/addtocart': {
      const product = ALL.find((p) => p.id === Number(body.id));
      cartFor(body.token).push({ title: product.title, price: product.price });
      return json(res, {});
    }
    case '/viewcart':
      return json(res, { Items: cartFor(body.token) });
    case '/deleteitem': {
      const cart = cartFor(body.token);
      cart.splice(Number(body.index), 1);
      return json(res, {});
    }
    default:
      return json(res, { error: 'not found' }, 404);
  }
});

const port = Number(process.env.PORT ?? 3210);
server.listen(port, () => console.log(`mock demoblaze on http://localhost:${port}`));
