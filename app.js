/**
 * 筋トレ記録ノート - ボタン入力＆テーブル表示
 */

// 種目定義リスト
const MACHINES = [
    { id: 'leg_press', name: 'レッグプレス' },
    { id: 'lat_pulldown', name: 'ラットプルダウン' },
    { id: 'chest_press', name: 'チェストプレス' },
    { id: 'total_abdominal', name: 'トータルアブドミナル' },
    { id: 'leg_curl', name: 'レッグカール' },
    { id: 'vertical', name: 'ヴァーティカル' },
    { id: 'pectoral', name: 'ペクトラル' },
    { id: 'adductor', name: 'アダクター' },
    { id: 'low_row', name: 'ローロー' },
    { id: 'leg_extension', name: 'レッグエクステンション' },
    { id: 'rotary_torso', name: 'ロータリートーソ' },
    { id: 'abductor', name: 'アブダクター' },
    { id: 'shoulder_press', name: 'ショルダープレス' },
    { id: 'treadmill', name: 'トレッドミル' }
];

const STORAGE_KEY = 'simple_workout_records_v3';

// 選択状態
let selectedMachineId = MACHINES[0].id;
let selectedWeight = 40; // 初期重量 (kg)
let selectedReps = 10;   // 初期回数 (回)

let appData = {}; // Format: { "YYYY-MM-DD": [ { id, machineId, name, weight, reps, createdAt }, ... ] }
let currentDate = getTodayString();

// DOM Elements
const currentDatePicker = document.getElementById('currentDatePicker');
const dateDisplay = document.getElementById('dateDisplay');
const prevDateBtn = document.getElementById('prevDateBtn');
const nextDateBtn = document.getElementById('nextDateBtn');
const todayBtn = document.getElementById('todayBtn');

const machineBtnGrid = document.getElementById('machineBtnGrid');
const weightBtnGrid = document.getElementById('weightBtnGrid');
const repsBtnGrid = document.getElementById('repsBtnGrid');

const lastRecordInfo = document.getElementById('lastRecordInfo');
const currentWeightDisplay = document.getElementById('currentWeightDisplay');
const currentRepsDisplay = document.getElementById('currentRepsDisplay');
const addRecordBtn = document.getElementById('addRecordBtn');
const submitBtnText = document.getElementById('submitBtnText');

const recordsTableBody = document.getElementById('recordsTableBody');
const emptyMessage = document.getElementById('emptyMessage');
const totalRecordsBadge = document.getElementById('totalRecordsBadge');
const toast = document.getElementById('toast');

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initDateControls();
    renderMachineButtons();
    renderWeightButtons();
    renderRepsButtons();
    
    // 初期選択種目の前回値呼び出し
    selectMachine(selectedMachineId);
    renderTable();
});

// 日付ヘルパー
function getTodayString() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function formatJapaneseDate(dateStr) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    return `${parts[0]}年${parseInt(parts[1], 10)}月${parseInt(parts[2], 10)}日 (${days[date.getDay()]})`;
}

// LocalStorage 保存・読込
function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            appData = JSON.parse(raw);
        } else {
            // 旧バージョンのデータ移行ケア (v2からの引き継ぎ)
            const oldRaw = localStorage.getItem('simple_workout_data_v2');
            if (oldRaw) {
                const oldData = JSON.parse(oldRaw);
                appData = convertV2ToV3(oldData);
                saveData();
            }
        }
    } catch (e) {
        console.error('Data load error', e);
        appData = {};
    }
}

function convertV2ToV3(oldData) {
    const newData = {};
    for (const dateKey in oldData) {
        newData[dateKey] = [];
        const dayData = oldData[dateKey];
        for (const mId in dayData) {
            const item = dayData[mId];
            const mObj = MACHINES.find(m => m.id === mId);
            if (mObj && (item.weight > 0 || item.reps > 0)) {
                newData[dateKey].push({
                    id: Date.now() + Math.random().toString(36).substring(2, 7),
                    machineId: mId,
                    name: mObj.name,
                    weight: item.weight,
                    reps: item.reps,
                    createdAt: new Date().toISOString()
                });
            }
        }
    }
    return newData;
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
        console.error('Data save error', e);
    }
}

// 日付コントロール
function initDateControls() {
    currentDatePicker.value = currentDate;
    updateDateText();

    currentDatePicker.addEventListener('change', (e) => {
        if (e.target.value) {
            currentDate = e.target.value;
            updateDateText();
            renderTable();
        }
    });

    prevDateBtn.addEventListener('click', () => changeDate(-1));
    nextDateBtn.addEventListener('click', () => changeDate(1));
    todayBtn.addEventListener('click', () => {
        currentDate = getTodayString();
        currentDatePicker.value = currentDate;
        updateDateText();
        renderTable();
    });

    addRecordBtn.addEventListener('click', handleAddRecord);
}

function changeDate(days) {
    const parts = currentDate.split('-');
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() + days);
    
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    currentDate = `${yyyy}-${mm}-${dd}`;
    
    currentDatePicker.value = currentDate;
    updateDateText();
    renderTable();
}

function updateDateText() {
    dateDisplay.textContent = formatJapaneseDate(currentDate);
}

// 1. 種目ボタンの描画
function renderMachineButtons() {
    machineBtnGrid.innerHTML = '';
    MACHINES.forEach(m => {
        const btn = document.createElement('button');
        btn.className = `btn-chip ${m.id === selectedMachineId ? 'active' : ''}`;
        btn.textContent = m.name;
        btn.dataset.id = m.id;
        btn.addEventListener('click', () => selectMachine(m.id));
        machineBtnGrid.appendChild(btn);
    });
}

// 種目選択処理（前回記録の自動呼び出し）
function selectMachine(machineId) {
    selectedMachineId = machineId;
    
    // 種目ボタンのハイライト更新
    const buttons = machineBtnGrid.querySelectorAll('.btn-chip');
    buttons.forEach(btn => {
        if (btn.dataset.id === machineId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // 前回の重量と回数を全過去履歴から探索
    const lastRecord = findLastRecordOfMachine(machineId);

    if (lastRecord) {
        selectedWeight = lastRecord.weight;
        selectedReps = lastRecord.reps;
        lastRecordInfo.textContent = `前回: ${lastRecord.weight}kg × ${lastRecord.reps}回 (${lastRecord.dateLabel})`;
        lastRecordInfo.classList.add('has-data');
    } else {
        // 前回記録なしの場合はデフォルト値
        selectedWeight = 40;
        selectedReps = 10;
        lastRecordInfo.textContent = '前回記録なし';
        lastRecordInfo.classList.remove('has-data');
    }

    // 重量・回数の選択状態UI更新
    updateWeightUI();
    updateRepsUI();
    updateSubmitBtnText();
}

// 直近の過去記録を検索するヘルパー関数
function findLastRecordOfMachine(machineId) {
    // 日付キーを降順（新しい順）でソート
    const sortedDates = Object.keys(appData).sort((a, b) => b.localeCompare(a));

    for (const dateKey of sortedDates) {
        const records = appData[dateKey];
        if (Array.isArray(records)) {
            // 同一種目の記録を探す（最新のものを取得するため逆順検索）
            for (let i = records.length - 1; i >= 0; i--) {
                if (records[i].machineId === machineId) {
                    const dateParts = dateKey.split('-');
                    const dateLabel = `${parseInt(dateParts[1], 10)}/${parseInt(dateParts[2], 10)}`;
                    return {
                        weight: records[i].weight,
                        reps: records[i].reps,
                        dateLabel: dateLabel
                    };
                }
            }
        }
    }
    return null;
}

// 2. 重量ボタンの描画 (5kgきざみで20kg～160kg)
function renderWeightButtons() {
    weightBtnGrid.innerHTML = '';
    for (let w = 20; w <= 160; w += 5) {
        const btn = document.createElement('button');
        btn.className = `btn-chip ${w === selectedWeight ? 'active' : ''}`;
        btn.textContent = `${w}kg`;
        btn.dataset.val = w;
        btn.addEventListener('click', () => {
            selectedWeight = w;
            updateWeightUI();
            updateSubmitBtnText();
        });
        weightBtnGrid.appendChild(btn);
    }
}

function updateWeightUI() {
    currentWeightDisplay.textContent = `${selectedWeight} kg`;
    const buttons = weightBtnGrid.querySelectorAll('.btn-chip');
    buttons.forEach(btn => {
        if (parseInt(btn.dataset.val, 10) === selectedWeight) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// 3. 回数ボタンの描画 (3回～20回)
function renderRepsButtons() {
    repsBtnGrid.innerHTML = '';
    for (let r = 3; r <= 20; r++) {
        const btn = document.createElement('button');
        btn.className = `btn-chip ${r === selectedReps ? 'active' : ''}`;
        btn.textContent = `${r}回`;
        btn.dataset.val = r;
        btn.addEventListener('click', () => {
            selectedReps = r;
            updateRepsUI();
            updateSubmitBtnText();
        });
        repsBtnGrid.appendChild(btn);
    }
}

function updateRepsUI() {
    currentRepsDisplay.textContent = `${selectedReps} 回`;
    const buttons = repsBtnGrid.querySelectorAll('.btn-chip');
    buttons.forEach(btn => {
        if (parseInt(btn.dataset.val, 10) === selectedReps) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// 登録ボタンのラベルテキスト更新
function updateSubmitBtnText() {
    const machineObj = MACHINES.find(m => m.id === selectedMachineId);
    const mName = machineObj ? machineObj.name : '';
    submitBtnText.textContent = `${mName} ${selectedWeight}kg × ${selectedReps}回 を登録する`;
}

// 4. 登録処理
function handleAddRecord() {
    if (!appData[currentDate]) {
        appData[currentDate] = [];
    }

    const machineObj = MACHINES.find(m => m.id === selectedMachineId);
    const newRecord = {
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
        machineId: selectedMachineId,
        name: machineObj ? machineObj.name : '',
        weight: selectedWeight,
        reps: selectedReps,
        createdAt: new Date().toISOString()
    };

    appData[currentDate].push(newRecord);
    saveData();
    renderTable();
    showToast(`${newRecord.name} (${newRecord.weight}kg × ${newRecord.reps}回) を登録しました`);

    // 登録後に前回バッジを最新に更新
    lastRecordInfo.textContent = `前回: ${newRecord.weight}kg × ${newRecord.reps}回 (今日)`;
    lastRecordInfo.classList.add('has-data');
}

// レコード削除
function deleteRecord(recordId) {
    if (!appData[currentDate]) return;

    appData[currentDate] = appData[currentDate].filter(r => r.id !== recordId);
    saveData();
    renderTable();
    showToast('記録を削除しました');
}

// 5. 記録の表示 (表 / テーブル形式)
function renderTable() {
    const records = appData[currentDate] || [];
    recordsTableBody.innerHTML = '';

    totalRecordsBadge.textContent = `${records.length}件`;

    if (records.length === 0) {
        emptyMessage.style.display = 'flex';
        recordsTableBody.parentElement.style.display = 'none';
        return;
    }

    emptyMessage.style.display = 'none';
    recordsTableBody.parentElement.style.display = 'table';

    records.forEach((r, index) => {
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td class="machine-name-cell">${r.name}</td>
            <td class="val-cell">${r.weight} <small>kg</small></td>
            <td class="val-cell">${r.reps} <small>回</small></td>
            <td>
                <button class="btn-delete-row" title="削除" onclick="deleteRecord('${r.id}')">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;

        recordsTableBody.appendChild(tr);
    });
}

// トースト通知表示
function showToast(msg) {
    toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color: #10b981;"></i> ${msg}`;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2200);
}
