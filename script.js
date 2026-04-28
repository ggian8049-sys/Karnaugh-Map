// script.js - Dikembangkan oleh Gian

let currentVars = 4;
let cellsData = Array(16).fill(0);

const kmapConfig = {
    2: { rows: ['0', '1'], cols: ['0', '1'], rowLabel: 'A', colLabel: 'B', map: (r, c) => r * 2 + c },
    3: { rows: ['0', '1'], cols: ['00', '01', '11', '10'], rowLabel: 'A', colLabel: 'BC', map: (r, c) => r * 4 + [0, 1, 3, 2][c] },
    4: { rows: ['00', '01', '11', '10'], cols: ['00', '01', '11', '10'], rowLabel: 'AB', colLabel: 'CD', map: (r, c) => [0, 1, 3, 2][r] * 4 + [0, 1, 3, 2][c] }
};

function changeVars(vars) {
    currentVars = vars;
    cellsData = Array(Math.pow(2, vars)).fill(0);
    updateButtonStyles(vars);
    renderTable();
    calculateAndDisplay();
}

function updateButtonStyles(vars) {
    document.querySelectorAll('.var-btn').forEach(btn => {
        if(parseInt(btn.dataset.var) === vars) {
            btn.classList.add('bg-blue-600', 'text-white', 'shadow-md');
            btn.classList.remove('bg-gray-100', 'text-gray-600');
        } else {
            btn.classList.remove('bg-blue-600', 'text-white', 'shadow-md');
            btn.classList.add('bg-gray-100', 'text-gray-600');
        }
    });
}

function toggleCell(index) {
    if (cellsData[index] === 0) cellsData[index] = 1;
    else if (cellsData[index] === 1) cellsData[index] = 'X';
    else cellsData[index] = 0;
    renderTable();
    calculateAndDisplay();
}

function clearMap() {
    cellsData.fill(0);
    renderTable();
    calculateAndDisplay();
}

function renderTable() {
    const config = kmapConfig[currentVars];
    const container = document.getElementById('tableContainer');
    let html = `<div class="absolute -top-6 -left-6 text-sm font-bold text-gray-400">${config.rowLabel} \\ ${config.colLabel}</div><table class="border-collapse"><thead><tr><th></th>`;
    config.cols.forEach(c => html += `<th class="px-3 py-2 text-center text-gray-600 font-mono">${c}</th>`);
    html += `</tr></thead><tbody>`;

    for (let r = 0; r < config.rows.length; r++) {
        html += `<tr><td class="px-3 py-4 text-right font-bold text-gray-600 font-mono">${config.rows[r]}</td>`;
        for (let c = 0; c < config.cols.length; c++) {
            const index = config.map(r, c);
            const val = cellsData[index];
            const bin = index.toString(2).padStart(currentVars, '0');
            let cls = `kmap-cell w-14 h-14 sm:w-20 sm:h-20 text-2xl font-bold font-mono `;
            if (val === 1) cls += "text-blue-600 bg-blue-50/50";
            else if (val === 'X') cls += "text-orange-500 bg-orange-50/50";
            else cls += "text-gray-300";
            html += `<td class="p-0"><div class="${cls}" onclick="toggleCell(${index})" data-binary="${bin}">${val}</div></td>`;
        }
        html += `</tr>`;
    }
    container.innerHTML = html + `</tbody></table>`;
}

// --- Algoritma Quine-McCluskey ---
function getDiff(s1, s2) {
    let diffs = 0, idx = -1;
    for (let i = 0; i < s1.length; i++) if (s1[i] !== s2[i]) { diffs++; idx = i; }
    return diffs === 1 ? idx : -1;
}

function covers(pattern, minterm) {
    for (let i = 0; i < pattern.length; i++) if (pattern[i] !== '-' && pattern[i] !== minterm[i]) return false;
    return true;
}

function calculateAndDisplay() {
    let result = solveKMap();
    const display = document.getElementById('resultText');
    const termsContainer = document.getElementById('termsContainer');
    
    display.innerText = "Y = " + (result.length === 1 && result[0].term === "0" ? "0" : result.map(r => r.term).join(" + "));
    
    termsContainer.innerHTML = '';
    if (result[0].binary && result[0].term !== "0") {
        document.getElementById('hoverInstruction').classList.remove('hidden');
        result.forEach(res => {
            const btn = document.createElement('div');
            btn.className = "px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-md text-sm font-mono cursor-help";
            btn.innerText = res.term;
            btn.onmouseenter = () => highlight(res.binary);
            btn.onmouseleave = () => unhighlight();
            termsContainer.appendChild(btn);
        });
    } else {
        document.getElementById('hoverInstruction').classList.add('hidden');
    }
}

function solveKMap() {
    let minterms = [], dontCares = [];
    cellsData.forEach((v, i) => {
        if (v === 1) minterms.push(i.toString(2).padStart(currentVars, '0'));
        if (v === 'X') dontCares.push(i.toString(2).padStart(currentVars, '0'));
    });

    if (minterms.length === 0) return [{ term: "0", binary: null }];
    if (minterms.length + dontCares.length === Math.pow(2, currentVars)) return [{ term: "1", binary: "-".repeat(currentVars) }];

    let primes = new Set(), combined = new Set(), current = [...new Set([...minterms, ...dontCares])];
    while (current.length > 0) {
        let next = new Set(); combined.clear();
        for (let i = 0; i < current.length; i++) {
            for (let j = i + 1; j < current.length; j++) {
                let d = getDiff(current[i], current[j]);
                if (d !== -1) {
                    next.add(current[i].substring(0, d) + '-' + current[i].substring(d + 1));
                    combined.add(current[i]); combined.add(current[j]);
                }
            }
        }
        current.forEach(t => { if (!combined.has(t)) primes.add(t); });
        current = Array.from(next);
    }

    let pis = Array.from(primes).filter(p => minterms.some(m => covers(p, m)));
    let uncovered = new Set(minterms), final = [];
    while (uncovered.size > 0) {
        let best = pis.reduce((a, b) => (Array.from(uncovered).filter(m => covers(b, m)).length > Array.from(uncovered).filter(m => covers(a, m)).length ? b : a));
        final.push(best);
        Array.from(uncovered).forEach(m => { if (covers(best, m)) uncovered.delete(m); });
    }

    const vars = ['A', 'B', 'C', 'D'];
    return final.map(b => ({ term: b.split('').map((v, i) => v === '-' ? '' : v === '1' ? vars[i] : vars[i] + "'").join('') || '1', binary: b }));
}

function highlight(p) {
    document.querySelectorAll('.kmap-cell').forEach(c => { if (covers(p, c.dataset.binary)) c.classList.add('highlighted'); });
}
function unhighlight() {
    document.querySelectorAll('.kmap-cell').forEach(c => c.classList.remove('highlighted'));
}

// Start
renderTable();