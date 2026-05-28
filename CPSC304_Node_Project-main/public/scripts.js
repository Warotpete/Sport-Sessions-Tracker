/*
 * These functions below are for various webpage functionalities. 
 * Each function serves to process data on the frontend:
 *      - Before sending requests to the backend.
 *      - After receiving responses from the backend.
 * 
 * To tailor them to your specific needs,
 * adjust or expand these functions to match both your 
 *   backend endpoints 
 * and 
 *   HTML structure.
 * 
 */


// This function checks the database connection and updates its status on the frontend.
async function checkDbConnection() {
    const statusElem = document.getElementById('dbStatus');
    const loadingGifElem = document.getElementById('loadingGif');

    const response = await fetch('/check-db-connection', {
        method: "GET"
    });

    // Hide the loading GIF once the response is received.
    loadingGifElem.style.display = 'none';
    // Display the statusElem's text in the placeholder.
    statusElem.style.display = 'inline';

    response.text()
    .then((text) => {
        statusElem.textContent = text;
    })
    .catch((error) => {
        statusElem.textContent = 'connection timed out';  // Adjust error handling if required.
    });
}

// Listener for athlete form submission
document.addEventListener('DOMContentLoaded', function() {
    const addAthleteForm = document.getElementById('addAthleteForm');
    if (addAthleteForm) {
        addAthleteForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const id = document.getElementById('athleteId').value;
            const name = document.getElementById('athleteName').value;
            const age = document.getElementById('athleteAge').value;
            const height = document.getElementById('athleteHeight').value;
            const weight = document.getElementById('athleteWeight').value;
            const msgElem = document.getElementById('addAthleteMsg');
            msgElem.textContent = '';
            try {
                const response = await fetch('/add-athlete', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, name, age, height, weight })
                });
                const result = await response.json();
                if (result.success) {
                    addAthleteForm.reset();
                    runAthleteTable(null);
                } else {
                    msgElem.textContent = result.message || 'Failed to add athlete.';
                }
            } catch (err) {
                msgElem.textContent = 'Error, cannot add Athlete';
            }
        });
    }

    const addSessionForm = document.getElementById('addSessionForm');
    if (addSessionForm) {
        addSessionForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const session_id = document.getElementById('sessionIdInput').value;
            const session_date = document.getElementById('sessionDate').value;
            const session_time = document.getElementById('sessionTime').value;
            const duration = document.getElementById('duration').value;
            const intensity = document.getElementById('intensity').value;
            const msgElem = document.getElementById('addSessionMsg');
            const sport = document.getElementById('sport').value;
            const type = document.getElementById('type').value;
            const athlete = document.getElementById('newSessionAthletes').value;
            const athletes = athlete ? [athlete] : [];

            if (!athletes || athletes.length === 0) {
                msgElem.textContent = "⚠️ Please select at least one athlete.";
                msgElem.style.color = 'red';
                return;
            }
            msgElem.textContent = '';
            try {
                const response = await fetch('/add-session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ session_id, session_date, session_time, duration, intensity, sport, type, athletes})
                });
                const result = await response.json();
                if (result.success) {
                    msgElem.textContent = result.message || 'Session added successfully!';
                    msgElem.style.color = 'green';
                    addSessionForm.reset();
                    await fetchAndDisplaySessionParticipation();

                } else {
                    msgElem.textContent = result.message || 'Failed to add session.';
                    msgElem.style.color = 'red';
                }
            } catch (err) {
                msgElem.textContent = 'Error, cannot add Session';
            }
        });
    }
});

// This function resets or initializes the demotable.
async function resetDemotable() {
    const response = await fetch("/initiate-demotable", {
        method: 'POST'
    });
    const responseData = await response.json();

    if (responseData.success) {
        const messageElement = document.getElementById('resetResultMsg');
        messageElement.textContent = "demotable initiated successfully!";
        fetchTableData();
    } else {
        alert("Error initiating table!");
    }
}

// Inserts new records into the demotable.
async function insertDemotable(event) {
    event.preventDefault();

    const idValue = document.getElementById('insertId').value;
    const nameValue = document.getElementById('insertName').value;

    const response = await fetch('/insert-demotable', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            id: idValue,
            name: nameValue
        })
    });

    const responseData = await response.json();
    const messageElement = document.getElementById('insertResultMsg');

    if (responseData.success) {
        messageElement.textContent = "Data inserted successfully!";
        fetchTableData();
    } else {
        messageElement.textContent = "Error inserting data!";
    }
}

// Updates names in the demotable.
async function updateNameDemotable(event) {
    event.preventDefault();

    const oldNameValue = document.getElementById('updateOldName').value;
    const newNameValue = document.getElementById('updateNewName').value;

    const response = await fetch('/update-name-demotable', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            oldName: oldNameValue,
            newName: newNameValue
        })
    });

    const responseData = await response.json();
    const messageElement = document.getElementById('updateNameResultMsg');

    if (responseData.success) {
        messageElement.textContent = "Name updated successfully!";
        fetchTableData();
    } else {
        messageElement.textContent = "Error updating name!";
    }
}

// Counts rows in the demotable.
// Modify the function accordingly if using different aggregate functions or procedures.
async function countDemotable() {
    const response = await fetch("/count-demotable", {
        method: 'GET'
    });

    const responseData = await response.json();
    const messageElement = document.getElementById('countResultMsg');

    if (responseData.success) {
        const tupleCount = responseData.count;
        messageElement.textContent = `The number of tuples in demotable: ${tupleCount}`;
    } else {
        alert("Error in count demotable!");
    }
}

// ATHLETES — display table
 
async function fetchAndDisplayAthletes() {
    const tableBody = document.getElementById('athletesTable').querySelector('tbody');
    const response  = await fetch('/athletes', { method: 'GET' });
    const { data }  = await response.json();
    tableBody.innerHTML = '';
    data.forEach(user => {
        const row = tableBody.insertRow();
        user.forEach((field, i) => { row.insertCell(i).textContent = field; });
    });
}
 
// SESSION PARTICIPATION — display table
 
async function fetchAndDisplaySessionParticipation() {
    const el = document.getElementById('sessionParticipationTable');
    if (!el) return;
    const tbody = el.querySelector('tbody');
    const response = await fetch('/session-participation');
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (!data || data.length === 0) {
        const tr = tbody.insertRow();
        const td = tr.insertCell(0);
        td.colSpan = 9;
        td.textContent = 'No sessions found.';
        td.style.color = '#aaa';
        return;
    }
    data.forEach(([session_id, date, time, duration, intensity, athletes, sport, type]) => {
        const tr = tbody.insertRow();
        [session_id, date, time, duration, intensity, athletes, sport, type].forEach((val, i) => {
            tr.insertCell(i).textContent = val ?? '—';
        });
        // Edit button
        const btn = document.createElement('button');
        btn.textContent = 'Edit';
        btn.style.cssText = 'padding:4px 12px; font-size:0.85rem;';
        btn.onclick = () => loadSessionForEdit(session_id, date, time, duration, intensity, sport, type);
        tr.insertCell(8).appendChild(btn);
    });
}

async function loadSessionForEdit(session_id, date, time, duration, intensity, sport, type) {
    document.getElementById('editSessionId').value  = session_id;
    document.getElementById('editDate').value       = date;
    document.getElementById('editTime').value       = time;
    document.getElementById('editDuration').value   = duration;
    document.getElementById('editIntensity').value  = intensity;
    document.getElementById('editSport').value      = sport === '—' ? '' : sport;
    document.getElementById('editType').value       = type;
    document.getElementById('updateSessionMsg').textContent  = '';
    document.getElementById('manageAthleteMsg').textContent  = '';

    await loadCurrentAthletes(session_id);
    await loadSessionAthleteDropdown(session_id);

    document.querySelector('[id="editSessionId"]').closest('section')
        .scrollIntoView({ behavior: 'smooth' });
}

// SESSION EDITOR FUNCTIONS

function loadSessionEditor(row) {
    const sessionId = row[0];

    document.getElementById('editSessionId').value = sessionId;
    document.getElementById('editDate').value = row[1];
    document.getElementById('editTime').value = row[2];
    document.getElementById('editDuration').value = row[3];
    document.getElementById('editIntensity').value = row[4];
    document.getElementById('editSport').value = row[6];
    document.getElementById('editType').value = row[7];

    loadSessionAthleteDropdown(sessionId);
    loadTeamsDropdown();
    loadLocationsDropdown();
    loadCurrentAthletes(sessionId);
}

document.addEventListener('click', (e) => {
    document.querySelectorAll('.dropdown-list').forEach(drop => {
        if (!drop.contains(e.target)) {
            drop.style.display = 'none';
        }
    });
});
 
// ATHLETE PROFILE MANAGER (existing: update athlete + add participation + delete condition)
 
let allAthletes = [];
 
async function fetchAthletesForUpdate() {
    const response  = await fetch('/athletes-for-update');
    const { data }  = await response.json();
    allAthletes     = data;
 
    const input          = document.getElementById('athleteSearchInput');
    const suggestionsBox = document.getElementById('athleteSuggestions');
 
    input.addEventListener('focus', () => showSuggestions(allAthletes));
    input.addEventListener('input', () => {
        const query    = input.value.toLowerCase();
        const filtered = query
            ? allAthletes.filter(([id, name]) => name.toLowerCase().includes(query))
            : allAthletes;
        showSuggestions(filtered);
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#athleteSearchInput') && !e.target.closest('#athleteSuggestions')) {
            suggestionsBox.style.display = 'none';
        }
    });
}
 
function showSuggestions(athletes) {
    const box = document.getElementById('athleteSuggestions');
    box.innerHTML = '';
    if (athletes.length === 0) {
        box.innerHTML = '<div style="padding:10px;color:#aaa;">No athletes found</div>';
        box.style.display = 'block';
        return;
    }
    athletes.forEach(([id, name, age, height, weight]) => {
        const item = document.createElement('div');
        item.textContent = name;
        item.style.cssText = 'padding:10px 15px;cursor:pointer;border-bottom:1px solid #f0f0f0;';
        item.addEventListener('mouseenter', () => item.style.background = '#f5f5f5');
        item.addEventListener('mouseleave', () => item.style.background = 'white');
        item.addEventListener('click', () => {
            document.getElementById('athleteSearchInput').value = name;
            document.getElementById('athleteSuggestions').style.display = 'none';
            loadAthleteProfile(id, name, age, height, weight);
        });
        box.appendChild(item);
    });
    box.style.display = 'block';
}
 
function loadAthleteProfile(id, name, age, height, weight) {
    document.getElementById('athleteProfilePanel').style.display = 'block';
    document.getElementById('profileAthleteTitle').textContent   = name;
    document.getElementById('updateAthleteId').value             = id;
    document.getElementById('updateAge').value                   = age;
    document.getElementById('updateHeight').value                = height;
    document.getElementById('updateWeight').value                = weight;
    document.getElementById('updateAthleteMsg').textContent      = '';
    document.getElementById('insertParticipationMsg').textContent = '';
    document.getElementById('deleteConditionMsg').textContent    = '';
    (async () => {
        await loadSports();
        await loadPositions();
        await loadAthletePositions(id);
    })();
    fetchConditionsForAthlete(id);
    fetchAndDisplaySessions();
    fetchCurrentSessions(id);
}

async function updateAthlete(event) {
    event.preventDefault();
    const msg = document.getElementById('updateAthleteMsg');
    const id  = document.getElementById('updateAthleteId').value;
    const response = await fetch('/update-athlete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            id:     Number(id),
            age:    Number(document.getElementById('updateAge').value),
            height: Number(document.getElementById('updateHeight').value),
            weight: Number(document.getElementById('updateWeight').value)
        })
    });
    const result = await response.json();
    msg.textContent = result.message;
    msg.style.color = result.success ? 'green' : 'red';
    if (result.success) { fetchAthletesForUpdate(); fetchAndDisplayAthletes(); }
}
 
async function insertParticipation(event) {
    event.preventDefault();
    const msg        = document.getElementById('insertParticipationMsg');
    const athlete_id = document.getElementById('updateAthleteId').value;
    const session_id = document.getElementById('sessionId').value;
    const response   = await fetch('/insert-participation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id, session_id })
    });
    const result = await response.json();
    msg.textContent = result.success
        ? 'Participation added successfully!'
        : 'Error: session ID may not exist or already added.';
    msg.style.color = result.success ? 'green' : 'red';
    if (result.success) fetchAndDisplaySessions();
    fetchCurrentSessions(athlete_id)
}
 
async function fetchAndDisplaySessions() {
    const athleteId = document.getElementById('updateAthleteId').value;
    const tbody = document.getElementById('sessionsTable').querySelector('tbody');
    const response = await fetch(`/sessions-not-joined/${athleteId}`);
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (data.length === 0) {
        const tr = tbody.insertRow();
        const td = tr.insertCell(0);
        td.colSpan = 3; td.textContent = 'No available sessions.'; td.style.color = '#aaa';
        return;
    }
    data.forEach(([id, date, intensity]) => {
        const tr = tbody.insertRow();
        [id, date, intensity].forEach((val, i) => { tr.insertCell(i).textContent = val ?? '—'; });
    });
}
 
async function fetchConditionsForAthlete(athleteId) {
    const tbody    = document.getElementById('dailyConditionsTable').querySelector('tbody');
    const response = await fetch('/daily-conditions');
    const { data } = await response.json();
    const filtered = data.filter(row => Number(row[5]) === Number(athleteId));
    tbody.innerHTML = '';
    if (filtered.length === 0) {
        const tr = tbody.insertRow();
        const td = tr.insertCell(0);
        td.colSpan = 5; td.textContent = 'No condition records found.'; td.style.color = '#aaa';
        return;
    }
    filtered.forEach(([conditionId,, sleep, health, injury]) => {
        const tr = tbody.insertRow();
        [conditionId, sleep, health, injury].forEach((val, i) => { tr.insertCell(i).textContent = val; });
        const btn = document.createElement('button');
        btn.textContent = 'Delete'; btn.style.backgroundColor = '#e74c3c';
        btn.onclick = () => deleteCondition(conditionId);
        tr.insertCell(4).appendChild(btn);
    });
}
 
async function deleteCondition(conditionId) {
    const msg = document.getElementById('deleteConditionMsg');
    if (!confirm(`Delete condition record #${conditionId}?`)) return;
    const response = await fetch(`/delete-condition/${conditionId}`, { method: 'DELETE' });
    const result   = await response.json();
    msg.textContent = result.message;
    msg.style.color = result.success ? 'green' : 'red';
    if (result.success) {
        fetchConditionsForAthlete(Number(document.getElementById('updateAthleteId').value));
    }
}
 
// INSERT: DailyConditions
 
async function insertDailyCondition(event) {
    event.preventDefault();
    const msg = document.getElementById('insertConditionMsg') || document.getElementById('deleteConditionMsg');
    const athlete_id    = document.getElementById('updateAthleteId').value;
    const sleep_quality = document.getElementById('newConditionSleep').value;
    const health        = document.getElementById('newConditionHealth').value;
    const injury        = document.getElementById('newConditionInjury').value || 'None';

    if (!athlete_id) { msg.textContent = 'Select an athlete first.'; msg.style.color = 'red'; return; }

    const response = await fetch('/daily-conditions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id, sleep_quality, health, injury })
    });
    const result = await response.json();
    msg.textContent = result.message;
    msg.style.color = result.success ? 'green' : 'red';
    if (result.success) {
        document.getElementById('insertConditionForm').reset();
        fetchConditionsForAthlete(Number(athlete_id));
    }
}
 
// UPDATE: Teams
 
async function fetchAndDisplayTeams() {
    const tbody    = document.getElementById('teamsTable').querySelector('tbody');
    const response = await fetch('/teams');
    const { data } = await response.json();
    tbody.innerHTML = '';
    data.forEach(([team_id, team_name, team_size, formation]) => {
        const tr = tbody.insertRow();
        [team_id, team_name, team_size, formation].forEach((val, i) => {
            tr.insertCell(i).textContent = val;
        });
        // "Edit" button pre-fills the form
        const btn = document.createElement('button');
        btn.textContent = 'Edit';
        btn.onclick = () => {
            document.getElementById('editTeamId').value      = team_id;
            document.getElementById('editTeamName').value    = team_name;
            document.getElementById('editTeamSize').value    = team_size;
            document.getElementById('updateTeamMsg').textContent = '';
        };
        tr.insertCell(4).appendChild(btn);
    });
}

 
async function updateTeam(event) {
    event.preventDefault();
    const msg      = document.getElementById('updateTeamMsg');
    const team_id  = Number(document.getElementById('editTeamId').value);
    const team_name = document.getElementById('editTeamName').value;
    const team_size = Number(document.getElementById('editTeamSize').value);
 
    if (!team_id || !team_name || isNaN(team_size)) {
        msg.textContent = 'Select a team to edit first.';
        msg.style.color = 'red';
        return;
    }
 
    const response = await fetch(`/teams/${team_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_name, team_size })
    });
    const result = await response.json();
    msg.textContent = result.message;
    msg.style.color = result.success ? 'green' : 'red';
    if (result.success) fetchAndDisplayTeams();
}

async function updatePerformance() {
    const session_id  = document.getElementById('editSessionId').value;
    const athlete_id  = document.getElementById('perfAthleteSelect').value;
    const stat_name   = document.getElementById('perfName').value.trim();
    const points      = document.getElementById('perfPoints').value;
    const rating      = document.getElementById('perfRating').value;

    if (!session_id) { alert('No session selected.'); return; }
    if (!athlete_id || athlete_id === '') { alert('Select an athlete first.'); return; }
    if (!stat_name)  { alert('Enter a stat name (e.g. Basketball Stats).'); return; }
    if (points === '' || rating === '') { alert('Enter points and rating.'); return; }

    const res = await fetch('/performance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            session_id: Number(session_id),
            athlete_id: Number(athlete_id),
            stat_name,
            points: Number(points),
            rating: Number(rating)
        })
    });
    const data = await res.json();
    const msg = document.getElementById('updateSessionMsg');
    msg.textContent = data.success ? 'Performance updated!' : 'Update failed: ' + (data.message || '');
    msg.style.color = data.success ? 'green' : 'red';
    if (data.success) {
        await loadCurrentAthletes(session_id);
    }
}

async function loadAthletesForNewSession() {
    const res = await fetch('/athletes');
    const json = await res.json();

    const select = document.getElementById('newSessionAthletes');
    if (!select) return;

    select.innerHTML = '';

    json.data.forEach(row => {
        const id = row[0];
        const name = row[1];
        select.add(new Option(name, id));
    });
}
 

// SELECTION: Athlete with unlimited AND/OR filter rows
 
let filterRowCount = 0;
 
function addFilterRow(logic) {
    const container = document.getElementById('filterRows');
    filterRowCount++;
    const div = document.createElement('div');
    div.id    = `filterRow_${filterRowCount}`;
    div.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:nowrap;';
 
    // Logic badge (AND/OR) — shown for all rows after the first
    const logicBadge       = document.createElement('span');
    logicBadge.textContent = logic;
    logicBadge.dataset.logic = logic;
    logicBadge.style.cssText = `
        display:inline-block;min-width:36px;text-align:center;padding:4px 8px;
        background:${logic === 'OR' ? '#f39c12' : '#2980b9'};color:white;
        border-radius:4px;font-size:0.85em;font-weight:bold;cursor:pointer;
    `;
    // Allow toggling AND ↔ OR
    logicBadge.addEventListener('click', () => {
        const current = logicBadge.dataset.logic;
        const next    = current === 'AND' ? 'OR' : 'AND';
        logicBadge.dataset.logic  = next;
        logicBadge.textContent    = next;
        logicBadge.style.background = next === 'OR' ? '#f39c12' : '#2980b9';
    });
 
    const colSel = document.createElement('select');
    colSel.className = 'filterCol';
    ['id','name','age','height','weight'].forEach(c => {
        const o = document.createElement('option');
        o.value = o.textContent = c;
        colSel.appendChild(o);
    });
 
    const opSel = document.createElement('select');
    opSel.className = 'filterOp';
    ['=','!=','<','>','<=','>=','LIKE'].forEach(op => {
        const o = document.createElement('option');
        o.value = o.textContent = op;
        opSel.appendChild(o);
    });
 
    const valInput = document.createElement('input');
    valInput.type        = 'text';
    valInput.placeholder = 'value';
    valInput.className   = 'filterVal';
    valInput.style.width = '100px';
 
    const removeBtn = document.createElement('button');
    removeBtn.textContent = '✕';
    removeBtn.type        = 'button';
    removeBtn.style.cssText = 'background:#e74c3c;color:white;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;';
    removeBtn.onclick = () => div.remove();
 
    if (filterRowCount > 1) div.appendChild(logicBadge);
    div.appendChild(colSel);
    div.appendChild(opSel);
    div.appendChild(valInput);
    div.appendChild(removeBtn);
    container.appendChild(div);
}
 
function clearAllFilters() {
    document.getElementById('filterRows').innerHTML = '';
    filterRowCount = 0;
    addFilterRow('AND');
    runAthleteTable(null);
}
 

 
 
// PROJECTION: Athlete — user picks columns AND drag-reorders them
 
function initProjectionDrag() {
    const container = document.getElementById('projectionRow');
    if (!container) return;

    container.querySelectorAll('.proj-item').forEach(item => {
        item.draggable = true;
        item.addEventListener('dragstart', () => item.classList.add('dragging'));
        item.addEventListener('dragend',   () => item.classList.remove('dragging'));
    });

    container.addEventListener('dragover', (e) => {
        e.preventDefault();
        const dragging  = container.querySelector('.dragging');
        const siblings  = [...container.querySelectorAll('.proj-item:not(.dragging)')];
        const next = siblings.find(s =>
            e.clientX <= s.getBoundingClientRect().left + s.getBoundingClientRect().width / 2
        );
        container.insertBefore(dragging, next || null);
    });
}
 
//Selection and Projection Query
async function runAthleteTable(event) {
    if (event) event.preventDefault();
    if (!document.getElementById('projectionRow')) return;

    // Get columns in current drag order
    const items   = document.querySelectorAll('#projectionRow .proj-item');
    const columns = [];
    items.forEach(div => {
        const cb = div.querySelector('input[type=checkbox]');
        if (cb && cb.checked) columns.push(cb.value);
    });

    if (columns.length === 0) {
        alert('Select at least one column.');
        return;
    }

    // Get filters
    const rows = document.querySelectorAll('#filterRows > div');
    const filters = [];
    rows.forEach(row => {
        const column   = row.querySelector('.filterCol').value;
        const operator = row.querySelector('.filterOp').value;
        const value    = row.querySelector('.filterVal').value.trim();
        const logicEl  = row.querySelector('[data-logic]');
        const logic    = logicEl ? logicEl.dataset.logic : 'AND';
        if (value !== '') filters.push({ column, operator, value, logic });
    });

    // First apply filters to get matching athlete IDs
    const selectionRes = await fetch('/selection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters })
    });
    const selectionData = await selectionRes.json();

    // Then apply projection with chosen columns
    const projRes = await fetch('/projection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columns })
    });
    const projData = await projRes.json();

    // Get IDs of filtered athletes (selection always returns id,name,age,height,weight)
    const filteredIds = new Set(selectionData.data.map(row => row[0]));

    // Filter projection rows to only show athletes that passed the selection filter
    // If no filters applied show all
    const finalRows = filters.length === 0
        ? projData.rows
        : projData.rows.filter(row => {
            // Find which column index is 'id' in the projected result
            const idIndex = columns.indexOf('id');
            if (idIndex === -1) return true; // if id not in columns, show all
            return filteredIds.has(row[idIndex]);
        });

    // Rebuild table header
    const table = document.getElementById('projectionResultTable');
    const thead = table.querySelector('thead tr');
    thead.innerHTML = '';
    projData.columns.forEach(col => {
        const th = document.createElement('th');
        th.textContent = col.toUpperCase();
        thead.appendChild(th);
    });

    const tbody = table.querySelector('tbody');
    tbody.innerHTML = '';
    finalRows.forEach(row => {
        const tr = tbody.insertRow();
        row.forEach((cell, i) => { tr.insertCell(i).textContent = cell ?? '—'; });
        const deleteCell = tr.insertCell(row.length);
        const deleteBtn  = document.createElement('button');
        deleteBtn.textContent    = 'Delete';
        deleteBtn.className      = 'delete-athlete-btn';
        deleteBtn.style.cssText  = 'background:#e74c3c;color:white;border:none;border-radius:4px;padding:4px 10px;cursor:pointer;';
        deleteBtn.onclick = async function () {
            if (confirm('Are you sure you want to delete this athlete?')) {
                const idIndex   = columns.indexOf('id');
                const athleteId = idIndex !== -1 ? row[idIndex] : row[0];
                const response  = await fetch(`/athletes/${athleteId}`, { method: 'DELETE' });
                const result    = await response.json();
                if (result.success) {
                    runAthleteTable(null);
                } else {
                    alert(result.message || 'Failed to delete athlete.');
                }
            }
        };
        deleteCell.appendChild(deleteBtn);
    });

    document.getElementById('selectionCount').textContent =
        `${finalRows.length} athlete(s) found.`;
}
 
 
// JOIN: Athlete + Session + Sport
 
async function runJoinQuery(event) {
    event.preventDefault();
    const msg       = document.getElementById('joinResultMsg');
    const sport     = document.getElementById('joinSport').value.trim();
    const intensity = document.getElementById('joinIntensity').value;
 
    if (!sport && intensity === 'Any') {
        msg.textContent = 'Please enter a sport name or select an intensity level (or both).';
        msg.style.color = 'red';
        return;
    }
 
    msg.textContent = '';
    const params    = new URLSearchParams();
    if (sport)              params.append('sport', sport);
    if (intensity !== 'Any') params.append('intensity', intensity);
 
    const response  = await fetch(`/join-athlete-sessions?${params.toString()}`);
    const result    = await response.json();
 
    const tbody = document.getElementById('joinResultTable').querySelector('tbody');
    tbody.innerHTML = '';
 
    if (!result.success) {
        msg.textContent = result.message;
        msg.style.color = 'red';
        return;
    }
    if (result.data.length === 0) {
        msg.textContent = 'No results found for those filters.';
        msg.style.color = '#888';
        return;
    }
 
    result.data.forEach(([athlete, date, time, intensity, sport, duration]) => {
        const tr = tbody.insertRow();
        [athlete, date, time, intensity, sport, duration].forEach((val, i) => {
            tr.insertCell(i).textContent = val ?? '—';
        });
    });
    msg.textContent = `${result.data.length} result(s).`;
    msg.style.color = 'green';
}
 
 
// QUERY 7: Aggregation with GROUP BY
 
async function runGroupBy() {
    const tbody = document.getElementById('groupByTable').querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="5" style="color:#888;">Loading...</td></tr>';
    const response = await fetch('/analytics/group-by');
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="color:#aaa;">No data found.</td></tr>';
        return;
    }
    data.forEach(([team_id, team_name, formation, athlete_count, session_count]) => {
        const tr = tbody.insertRow();
        [team_id, team_name, formation, athlete_count, session_count].forEach((val, i) => {
            tr.insertCell(i).textContent = val ?? '—';
        });
    });
}
 

// QUERY 8: Aggregation with HAVING
 
async function runHaving() {
    const tbody = document.getElementById('havingTable').querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="3" style="color:#888;">Loading...</td></tr>';
    const response = await fetch('/analytics/having');
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="color:#aaa;">No locations hosted more than one session.</td></tr>';
        return;
    }
    data.forEach(([sport, avg_rating, sessions]) => {
        const tr = tbody.insertRow();
        [sport, avg_rating, sessions].forEach((val, i) => {
            tr.insertCell(i).textContent = val ?? '—';
        });
    });
}
 

// QUERY 9: Nested Aggregation with GROUP BY
 
async function runNestedAggregation() {
    const tbody = document.getElementById('nestedAggTable').querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="3" style="color:#888;">Loading...</td></tr>';  // ← 2 → 3
    const response = await fetch('/analytics/nested-aggregation');
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="color:#aaa;">No results found.</td></tr>';  // ← 2 → 3
        return;
    }
    data.forEach(([id, name, session_count]) => {   // ← updated destructuring
        const tr = tbody.insertRow();
        [id, name, session_count].forEach((val, i) => {   // ← updated array
            tr.insertCell(i).textContent = val ?? '—';
        });
    });
}
 

// QUERY 10: Division
 
async function runDivision() {
    const tbody = document.getElementById('divisionTable').querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="2" style="color:#888;">Loading...</td></tr>';
    const response = await fetch('/analytics/division');
    const { data } = await response.json();
    tbody.innerHTML = '';
    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" style="color:#aaa;">No athletes qualify.</td></tr>';
        return;
    }
    data.forEach(([id, name]) => {
        const tr = tbody.insertRow();
        [id, name].forEach((val, i) => { tr.insertCell(i).textContent = val ?? '—'; });
    });
}

async function loadSports() {
    const sports = ["Soccer", "Basketball", "Badminton", "Tennis", "Volleyball"];

    const select = document.getElementById('sportSelect');
    if (!select) return;

    select.innerHTML = '';

    sports.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        select.appendChild(opt);
    });

    if (sports.length > 0) {
        select.value = sports[0];
    }

    await loadPositions(); 
}

async function loadPositions() {
    const sportSelect = document.getElementById('sportSelect');
    const positionSelect = document.getElementById('positionSelect');

    if (!sportSelect || !positionSelect) return;

    const sport = sportSelect.value;
    if (!sport) return;

    const res = await fetch(`/positions-by-sport?sport=${sport}`);
    const { data } = await res.json();

    positionSelect.innerHTML = '';

    if (!data || data.length === 0) {
        const opt = document.createElement('option');
        opt.textContent = 'No positions available';
        opt.disabled = true;
        positionSelect.appendChild(opt);
        return;
    }

    data.forEach(([id, name]) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = name;
        positionSelect.appendChild(opt);
    });
}

async function addPosition() {
    const athlete_id = document.getElementById('updateAthleteId').value;
    const position_id = document.getElementById('positionSelect').value;

    const res = await fetch('/add-position', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id, position_id })
    });

    const result = await res.json();
    document.getElementById('positionMsg').textContent =
        result.success ? 'Added!' : 'Error adding position';

    loadAthletePositions(athlete_id);
}

async function loadAthletePositions(athlete_id) {
    const res = await fetch(`/athlete-positions?athlete_id=${athlete_id}`);
    const { data } = await res.json();

    const tbody = document.getElementById('positionTable')?.querySelector('tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!data || data.length === 0) {
        const tr = tbody.insertRow();
        const td = tr.insertCell(0);
        td.colSpan = 2;
        td.textContent = 'No positions assigned';
        td.style.color = '#888';
        return;
    }

    data.forEach(([position, sport]) => {
        const tr = tbody.insertRow();
        tr.insertCell(0).textContent = sport;
        tr.insertCell(1).textContent = position;
    });
}

async function fetchCurrentSessions(athleteId) {
    const tbody = document.getElementById('currentSessionsTable').querySelector('tbody');
    const res = await fetch(`/athlete-sessions/${athleteId}`);
    const { data } = await res.json();
    tbody.innerHTML = '';
    if (!data || data.length === 0) {
        const tr = tbody.insertRow();
        const td = tr.insertCell(0);
        td.colSpan = 3; td.textContent = 'No sessions yet.'; td.style.color = '#aaa';
        return;
    }
    data.forEach(([id, date, intensity]) => {
        const tr = tbody.insertRow();
        [id, date, intensity].forEach((val, i) => { tr.insertCell(i).textContent = val ?? '—'; });
    });
}

async function loadAthletesDropdown() {
    const res = await fetch('/athletes');
    const data = await res.json();

    const select = document.getElementById('athleteSelect');
    const perfSelect = document.getElementById('perfAthleteSelect');

    select.innerHTML = '';
    perfSelect.innerHTML = '';

    data.data.forEach(([id, name]) => {
        const opt1 = new Option(name, id);
        const opt2 = new Option(name, id);

        select.add(opt1);
        perfSelect.add(opt2);
    });
}

async function loadTeamsDropdown() {
    const res = await fetch('/teams');
    const data = await res.json();
    const select = document.getElementById('teamSelect');
    select.innerHTML = '';
    data.data.forEach(([team_id, team_name]) => {
        select.add(new Option(team_name, team_id));
    });
}

async function loadLocationsDropdown() {
    try {
        const res = await fetch('/locations');
        const json = await res.json();

        const select = document.getElementById('locationSelect');
        if (!select) return;

        select.innerHTML = '';

        if (!json.data || json.data.length === 0) {
            select.add(new Option("No locations", ""));
            return;
        }

        json.data.forEach(row => {
            const id = row[0];
            const name = row[1] || `Location ${id}`;

            select.add(new Option(name, id));
        });

    } catch (err) {
        console.error("Location dropdown error:", err);
    }
}

async function loadCurrentAthletes(session_id) {
    try {
        const res = await fetch(`/session-athletes?session_id=${session_id}`);
        const json = await res.json();

        const table = document.getElementById('currentAthletesList');
        const tbody = table.querySelector('tbody');   // ✅ FIX HERE

        if (!tbody) return;

        tbody.innerHTML = '';   // ✅ ONLY clear body

        if (!json.data || json.data.length === 0) {
            const row = tbody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 4;
            cell.textContent = 'No athletes';
            cell.style.color = '#aaa';
            return;
        }

        json.data.forEach(row => {
            const name = row[1];
            const stat = row[2] || 'No performance';
            const points = row[3] ?? '-';
            const rating = row[4] ?? '-';

            const tr = tbody.insertRow();

            tr.insertCell(0).textContent = name;
            tr.insertCell(1).textContent = stat;
            tr.insertCell(2).textContent = points;
            tr.insertCell(3).textContent = rating;
        });

    } catch (err) {
        console.error(err);
    }
}

async function loadSessionAthleteDropdown(session_id) {
    try {
        const res = await fetch(`/session-athletes?session_id=${session_id}`);
        const json = await res.json();

        const select = document.getElementById('perfAthleteSelect');
        if (!select) return;

        select.innerHTML = '';

        if (!json.data || json.data.length === 0) {
            select.add(new Option("No athletes", ""));
            return;
        }

        json.data.forEach(row => {
            const id = row[0];
            const name = row[1];

            select.add(new Option(name, id));
        });

    } catch (err) {
        console.error("Session athlete dropdown error:", err);
    }
}

async function updateSession() {
    const id = document.getElementById('editSessionId').value;
    if (!id) { alert("No session selected"); return; }

    const date      = document.getElementById('editDate').value;
    const time      = document.getElementById('editTime').value;
    const duration  = document.getElementById('editDuration').value;
    const intensity = document.getElementById('editIntensity').value;
    const sport     = document.getElementById('editSport').value;
    const type      = document.getElementById('editType').value;

    try {
        const res = await fetch(`/sessions/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, time, duration, intensity, sport, type })
        });
        const data = await res.json();
        const msg = document.getElementById('updateSessionMsg');
        msg.textContent = data.success ? 'Session updated!' : 'Update failed: ' + data.message;
        msg.style.color = data.success ? 'green' : 'red';
        if (data.success) fetchAndDisplaySessionParticipation();
    } catch (err) {
        console.error(err);
    }
}

async function addAthleteToSession() {
    const athlete_id = document.getElementById('athleteSelect').value;
    const session_id = document.getElementById('editSessionId').value;

    const res = await fetch('/insert-participation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id, session_id })
    });

    const data = await res.json();

    const msg = document.getElementById('manageAthleteMsg');
    msg.textContent = data.success ? "Athlete added" : "Failed to add";
    msg.style.color = data.success ? "green" : "red";

    loadCurrentAthletes(session_id);
}

async function removeAthleteFromSession() {
    const athlete_id = document.getElementById('athleteSelect').value;
    const session_id = document.getElementById('editSessionId').value;

    // check current athletes
    const resCheck = await fetch(`/session-athletes?session_id=${session_id}`);
    const json = await resCheck.json();

    const athleteCount = json.data ? json.data.length : 0;

    // IF LAST ATHLETE
    if (athleteCount === 1) {
        const confirmDelete = confirm(
            "This is the last athlete.\n\nRemoving will DELETE the entire session.\n\nContinue?"
        );

        if (!confirmDelete) return;

        // DELETE SESSION
        await fetch(`/sessions/${session_id}`, {
            method: 'DELETE'
        });

        alert("Session deleted.");

        // refresh table
        await fetchAndDisplaySessionParticipation();

        // clear edit panel
        document.getElementById('currentAthletesList').querySelector('tbody').innerHTML = '';
        document.getElementById('editSessionId').value = '';

        return;
    }
    const res = await fetch('/participation', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id, session_id })
    });

    const data = await res.json();

    const msg = document.getElementById('manageAthleteMsg');
    msg.textContent = data.success ? "Athlete removed" : "Failed to remove";
    msg.style.color = data.success ? "green" : "red";

    loadCurrentAthletes(session_id);
}

// INIT
 
function fetchTableData() {
    runAthleteTable(null);
}
 
window.onload = function () {
    checkDbConnection();

    // INDEX PAGE ONLY
    if (document.getElementById('projectionRow')) {
        runAthleteTable(null);
        fetchAthletesForUpdate();
        fetchAndDisplayTeams();
        addFilterRow('AND');
        initProjectionDrag();
        loadAthletesForNewSession();
        
        document.getElementById('updateAthleteForm')?.addEventListener('submit', updateAthlete);
        document.getElementById('insertParticipation')?.addEventListener('submit', insertParticipation);
        document.getElementById('insertConditionForm')?.addEventListener('submit', insertDailyCondition);
        document.getElementById('updateTeamForm')?.addEventListener('submit', updateTeam);
        document.getElementById('addTeamForm')?.addEventListener('submit', async function(event) {
            event.preventDefault();
            const msg       = document.getElementById('addTeamMsg');
            const team_id   = document.getElementById('newTeamId').value;
            const team_name = document.getElementById('newTeamName').value;
            const formation = document.getElementById('newFormation').value;
            const team_size = Number(document.getElementById('newTeamSize').value);
            const response  = await fetch('/add-team', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ team_id, team_name, team_size, formation })
            });
            const result = await response.json();
            msg.textContent = result.message;
            msg.style.color = result.success ? 'green' : 'red';
            if (result.success) {
                document.getElementById('addTeamForm').reset();
                fetchAndDisplayTeams();
            }
        });
        document.getElementById('athleteTableForm')?.addEventListener('submit', runAthleteTable);
        document.getElementById('sportSelect')?.addEventListener('change', loadPositions);
        document.getElementById('addPositionBtn')?.addEventListener('click', addPosition);
    }

    // SESSIONS PAGE ONLY
    if (document.getElementById('sessionParticipationTable')) {
        fetchAndDisplaySessionParticipation();
        loadAthletesDropdown();
        loadTeamsDropdown();
        loadAthletesForNewSession();
        loadLocationsDropdown();
        document.getElementById('joinForm')?.addEventListener('submit', runJoinQuery);
    }
};