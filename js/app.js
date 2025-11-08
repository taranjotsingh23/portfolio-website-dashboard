const ENDPOINT_BASE = '/.netlify/functions/get-stats-proxy';

function $(sel){ return document.querySelector(sel); }

let chart = null;

function isoDateInput(val){
  // val is Date or ISO string
  const d = val ? new Date(val) : new Date();
  const iso = d.toISOString().slice(0,10);
  return iso;
}

function getSavedSecret(){ return localStorage.getItem('admin_stats_secret') || null; }
function setSavedSecret(s){ localStorage.setItem('admin_stats_secret', s); }

async function promptSecret(){
  const prev = getSavedSecret() || '';
  const s = prompt('Enter STATS_SECRET (keeps locally in your browser):', prev);
  if (s !== null){
    setSavedSecret(s.trim());
    showMessage('Secret saved locally (only in this browser).', false);
  }
}

function showMessage(msg, isError){
  const el = $('#error-msg');
  el.textContent = msg || '';
  el.style.display = msg ? 'block' : 'none';
  if (!msg) return;
  if (isError) el.classList.add('error'); else el.classList.remove('error');
  setTimeout(()=> { el.textContent = ''; }, 6000);
}

async function fetchStats(startISO, endISO){
  const secret = getSavedSecret();
  if (!secret){
    showMessage('No secret set — click "Set / Update" to enter STATS_SECRET', true);
    throw new Error('Missing secret');
  }

  const url = `${ENDPOINT_BASE}?start=${encodeURIComponent(startISO)}&end=${encodeURIComponent(endISO)}&secret=${encodeURIComponent(secret)}`;
  const res = await fetch(url);
  if (!res.ok){
    const text = await res.text();
    throw new Error(`Status ${res.status}: ${text}`);
  }
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Invalid response');
  return data;
}

function updateStatsUI(data){
  $('#new-count').textContent = data.newVisits ?? '0';
  $('#returning-count').textContent = data.returningVisits ?? '0';
  $('#total-count').textContent = data.totalEvents ?? '0';
  $('#last-updated').textContent = 'Last updated: ' + (new Date().toLocaleString());
}

function renderChart(data){
  const ctx = document.getElementById('visitors-chart').getContext('2d');
  const newV = data.newVisits ?? 0;
  const retV = data.returningVisits ?? 0;
  const total = data.totalEvents ?? (newV + retV);

  const labels = ['New', 'Returning', 'Total'];
  const values = [newV, retV, total];
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Visitors (events)',
        data: values,
        backgroundColor: ['rgba(54,162,235,0.8)','rgba(75,192,192,0.8)','rgba(153,102,255,0.8)']
      }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true } }
    }
  });
}

async function refresh(){
  const sd = $('#start-date').value;
  const ed = $('#end-date').value;
  if (!sd || !ed){ showMessage('Select both start and end dates', true); return; }
  $('#refresh-btn').disabled = true;
  $('#apply-range').disabled = true;
  try{
    const data = await fetchStats(sd + 'T00:00:00.000Z', ed + 'T23:59:59.999Z');
    updateStatsUI(data);
    renderChart(data);
    showMessage('', false);
  } catch(err){
    showMessage('Error fetching stats: ' + err.message, true);
  } finally {
    $('#refresh-btn').disabled = false;
    $('#apply-range').disabled = false;
  }
}

function init(){
  // date defaults: last 7 days
  const today = new Date();
  const prior = new Date(); prior.setDate(today.getDate() - 7);
  $('#start-date').value = isoDateInput(prior);
  $('#end-date').value = isoDateInput(today);

  // button handlers
  $('#set-secret-btn').addEventListener('click', promptSecret);
  $('#refresh-btn').addEventListener('click', refresh);
  $('#apply-range').addEventListener('click', refresh);

  // auto-load if secret exists
  if (getSavedSecret()){
    // small delay to render UI
    setTimeout(refresh, 200);
  } else {
    showMessage('No secret saved. Click "Set / Update" to enter STATS_SECRET (kept locally).', false);
  }
}

document.addEventListener('DOMContentLoaded', init);