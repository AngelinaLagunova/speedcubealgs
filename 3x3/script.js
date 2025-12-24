// function mainPage() {
//     console.log(123);
//     window.open("../index.html", '_blank');
// };



// ========== НАСТРОЙКИ ДЛЯ РАЗНЫХ МЕТОДОВ ==========

// По умолчанию CLL, но будет переопределяться в каждом HTML файле
const CURRENT_METHOD = window.CURRENT_METHOD || 'CLL';

// Проверка
if (!window.CURRENT_METHOD) {
    console.warn('⚠️ window.CURRENT_METHOD не установлен! Используется CLL по умолчанию.');
}

// Конфигурация для каждого метода
const METHODS_CONFIG = {
    'Oll': {
        totalCases: 57,
        caseNames: ["Петушок", "Большая молния", "С кейс", "Рёбра", "Крестовой", "Точка", "Y кейсы", "Палки", "Г кейс", "Мягкий знак", "Стелс", "Молния", "Квадрат", "Тэшка", "М кейс"],
        caseImgPrefixes: ["Awkward Shape", "Big Lightning Bolt", "C Shape", "Corners Oriented", "Cross", "Dot", "Fish Shape", "I Shape", "Knight Move Shape", "P Shape", "Small L Shape", "Small Lightning Bolt", "Square Shape", "T Shape", "W Shape"],
        casesPerGroup: [4, 2, 2, 2, 7, 8, 4, 4, 4, 4, 6, 4, 2, 2, 2],
        folder: "Картинки/Oll/",
        localStorageKey: 'ollRowStates'
    },
};

// Получаем конфигурацию текущего метода
const config = METHODS_CONFIG[CURRENT_METHOD];
if (!config) {
    console.error(`Метод "${CURRENT_METHOD}" не найден в конфигурации`);
}

// ========== ПЕРЕМЕННЫЕ ==========

const CasesNames = config.caseNames;
const CasesNamesImgs = config.caseImgPrefixes;
const casesPerGroup = config.casesPerGroup;
const IMAGES_FOLDER = config.folder;
const LOCAL_STORAGE_KEY = config.localStorageKey;
const TOTAL_CASES = config.totalCases;

// Состояния строк
let rowStates = {};

// ========== ФУНКЦИИ ДЛЯ РАБОТЫ С СОСТОЯНИЯМИ ==========

function initRowStates() {
    const savedRowStates = localStorage.getItem(LOCAL_STORAGE_KEY);
    
    if (savedRowStates) {
        rowStates = JSON.parse(savedRowStates);
    } else {
        // Инициализируем все строки как не тронутые
        for (let group = 0; group < CasesNames.length; group++) {
            const groupImgPrefix = CasesNamesImgs[group];
            const casesInThisGroup = casesPerGroup[group];
            
            for (let caseInGroup = 1; caseInGroup <= casesInThisGroup; caseInGroup++) {
                const caseKey = groupImgPrefix + caseInGroup;
                rowStates[caseKey] = 0; // 0 = не тронутая
            }
        }
        saveRowStates();
    }
}

function saveRowStates() {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rowStates));
    updateCounters();
}

// ========== СЧЁТЧИКИ ==========

function updateCounters() {
    let total = 0;
    let untouched = 0;
    let learning = 0;
    let learned = 0;
    
    for (const caseKey in rowStates) {
        total++;
        switch(rowStates[caseKey]) {
            case 0: untouched++; break;
            case 1: learning++; break;
            case 2: learned++; break;
        }
    }
    
    document.getElementById('total-count').textContent = total;
    document.getElementById('untouched-count').textContent = untouched;
    document.getElementById('learning-count').textContent = learning;
    document.getElementById('learned-count').textContent = learned;
}

// ========== ВНЕШНИЙ ВИД ==========

function updateRowAppearance(rowElements, state) {
    rowElements.forEach(element => {
        element.classList.remove('row-untouched', 'row-learning', 'row-learned');
        
        switch(state) {
            case 0:
                element.classList.add('row-untouched');
                element.style.backgroundColor = '';
                break;
            case 1:
                element.classList.add('row-learning');
                element.style.backgroundColor = 'rgb(255, 204, 0)';
                break;
            case 2:
                element.classList.add('row-learned');
                element.style.backgroundColor = 'rgb(0, 160, 0)';
                break;
        }
    });
}

function changeRowState(caseKey, rowElements, event) {
    if (event) event.stopPropagation();
    
    let currentState = rowStates[caseKey] || 0;
    currentState = (currentState + 1) % 3;
    rowStates[caseKey] = currentState;
    
    updateRowAppearance(rowElements, currentState);
    saveRowStates();
}

// ========== ПАРСЕР CSV (нужно будет добавить для каждого метода) ==========

// Ваш существующий парсер CLL (оставьте как есть)
// ========== CSV ДАННЫЕ ДЛЯ ВСЕХ МЕТОДОВ ==========

// EG2
// const EG2_CSV = ``;



// ========== УНИВЕРСАЛЬНЫЙ ПАРСЕР ==========

function parseAlgCsv(csvString, methodName) {
    const rows = csvString.split('\n');
    const algorithms = {};
    
    // Определяем структуру групп для каждого метода
    const groupStructures = {
        'Oll': {
            
        }
    };
    
    const groupCaseNames = groupStructures[methodName];
    if (!groupCaseNames) {
        console.error(`Структура для метода "${methodName}" не найдена`);
        return {};
    }
    
    // Инициализируем пустые массивы
    for (const group in groupCaseNames) {
        for (const caseName of groupCaseNames[group]) {
            algorithms[caseName] = [];
        }
    }
    
    let currentGroup = '';
    
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i].trim();
        if (!row) continue;
        
        const columns = row.split(',');
        
        // Заголовок группы
        if (columns.length >= 7 && columns[0] && !columns[1]) {
            currentGroup = columns[0].trim();
            continue;
        }
        
        if (currentGroup && groupCaseNames[currentGroup]) {
            const caseNamesForGroup = groupCaseNames[currentGroup];
            
            for (let j = 1; j < columns.length; j++) {
                const alg = columns[j].trim();
                if (alg && j - 1 < caseNamesForGroup.length) {
                    const caseName = caseNamesForGroup[j - 1];
                    algorithms[caseName].push(alg);
                }
            }
        }
    }
    
    return algorithms;
}

// ========== КЭШ ДЛЯ ПАРСИНГА ==========

const algorithmsCache = {};

function getAlgorithmsForCase(caseKey) {
    // Если ещё не парсили для этого метода, парсим
    if (!algorithmsCache[CURRENT_METHOD]) {
        let csvData;
        switch(CURRENT_METHOD) {
            case 'Oll':
                csvData = Oll_CSV;
                break;
            default:
                console.error(`CSV для метода "${CURRENT_METHOD}" не найден`);
                return [];
        }
        
        algorithmsCache[CURRENT_METHOD] = parseAlgCsv(csvData, CURRENT_METHOD);
    }
    
    // Возвращаем алгоритмы для конкретного случая
    return algorithmsCache[CURRENT_METHOD][caseKey] || [];
}

// ========== ДЛЯ ОБРАТНОЙ СОВМЕСТИМОСТИ ==========

// Оставляем старый парсер (если он используется где-то ещё в коде)
function parseCllCsv(csvString) {
    return parseAlgCsv(csvString, 'CLL');
}

// Парсим CLL (для обратной совместимости)
const cllAlgorithms = parseCllCsv(CLL_CSV);



// Функция для получения алгоритмов (пока только для CLL)


// ========== СОЗДАНИЕ СЕТКИ ==========

function updateGridRows() {
    const gridElement = document.getElementById('grid');
    if (gridElement) {
        gridElement.style.gridTemplateRows = `repeat(${TOTAL_CASES}, 150px)`;
    }
}

function createGrid() {
    initRowStates();
    updateGridRows();
    
    const grid = document.getElementById('grid');
    if (!grid) {
        console.error('Элемент с id="grid" не найден');
        return;
    }
    
    const rowElementsMap = {};
    
    for (let group = 0; group < CasesNames.length; group++) {
        const casesInThisGroup = casesPerGroup[group];
        const groupName = CasesNames[group];
        const groupImgPrefix = CasesNamesImgs[group];
        
        for (let caseInGroup = 1; caseInGroup <= casesInThisGroup; caseInGroup++) {
            const fullCaseName = groupName + caseInGroup;
            const imgFileName = groupImgPrefix + caseInGroup + ".png";
            const caseKey = groupImgPrefix + caseInGroup;
            
            const currentRowElements = [];
            
            // Имя кейса
            let caseElement = document.createElement('p');
            caseElement.textContent = fullCaseName;
            currentRowElements.push(caseElement);
            grid.append(caseElement);
            
            // Картинка
            let img = document.createElement('img');
            img.src = IMAGES_FOLDER + imgFileName;
            img.alt = fullCaseName + " case";
            currentRowElements.push(img);
            grid.append(img);
            
            // Контейнер для алгоритмов
            let algoritmDiv = document.createElement('div');
            algoritmDiv.className = "flexbox";
            currentRowElements.push(algoritmDiv);
            
            // Алгоритмы
            const caseAlgorithms = getAlgorithmsForCase(caseKey);
            
            for (let algNum = 0; algNum < 4; algNum++) {
                let algoritm = document.createElement('p');
                
                if (algNum < caseAlgorithms.length) {
                    algoritm.textContent = caseAlgorithms[algNum];
                } else {
                    algoritm.textContent = "";
                }
                
                algoritmDiv.append(algoritm);
            }
            
            grid.append(algoritmDiv);
            rowElementsMap[caseKey] = currentRowElements;
            
            // Обработчики кликов
            currentRowElements.forEach(element => {
                element.style.cursor = 'pointer';
                const clickHandler = function(event) {
                    changeRowState(caseKey, currentRowElements, event);
                };
                element._rowClickHandler = clickHandler;
                element.addEventListener('click', clickHandler);
            });
            
            // Восстанавливаем состояние
            if (rowStates[caseKey] !== undefined) {
                updateRowAppearance(currentRowElements, rowStates[caseKey]);
            }
        }
    }
    
    return rowElementsMap;
}

// ========== КНОПКА СБРОСА ==========

function addResetButton() {
    const grid = document.getElementById('grid');
    if (!grid) return;
    
    const resetButton = document.createElement('button');
    resetButton.textContent = `Сбросить прогресс ${CURRENT_METHOD}`;
    resetButton.style.cssText = `
        display: block;
        margin: 20px auto;
        padding: 10px 20px;
        font-size: 16px;
        background-color: #ff4444;
        color: white;
        border: none;
        border-radius: 5px;
        cursor: pointer;
    `;
    resetButton.classList.add("resetButtoner");

    resetButton.addEventListener('click', function() {
        if (confirm(`Сбросить весь прогресс для ${CURRENT_METHOD}?`)) {
            localStorage.removeItem(LOCAL_STORAGE_KEY);
            location.reload();
        }
    });
    
    grid.parentNode.insertBefore(resetButton, grid);
}

// ========== ИНФОРМАЦИЯ ==========

function addInfoText() {
    const infoText = document.createElement('div');
    infoText.innerHTML = `
        <div style="text-align: center; font-size: 14px; color: #aaa; margin: 10px auto; max-width: 800px;">
            <p>💡 <strong>Как использовать:</strong></p>
            <p style="font-size: 12px; margin: 5px 0;">
                Кликните на ЛЮБОМ элементе строки чтобы изменить статус:
            </p>
            <p style="font-size: 12px; margin: 5px 0;">
                <span style="background-color: rgb(56, 56, 56); padding: 2px 5px;">Серый</span> → 
                <span style="background-color: rgb(255, 204, 0); color: black; padding: 2px 5px;">Жёлтый</span> → 
                <span style="background-color: rgb(0, 160, 0); color: white; padding: 2px 5px;">Зелёный</span>
            </p>
            <p style="font-size: 12px; margin: 5px 0;">
                Метод: <strong>${CURRENT_METHOD}</strong> | Ситуаций: <strong>${TOTAL_CASES}</strong>
            </p>
        </div>
    `;
    
    const resetButton = document.querySelector('.resetButtoner');
    if (resetButton) {
        resetButton.parentNode.insertBefore(infoText, resetButton.nextSibling);
    }
}

// ========== ЗАПУСК ПРИ ЗАГРУЗКЕ СТРАНИЦЫ ==========

document.addEventListener('DOMContentLoaded', function() {
    // Создаем сетку
    createGrid();
    
    // Обновляем счётчики
    updateCounters();
    
    // Добавляем кнопку сброса
    addResetButton();
    
    // Добавляем информацию
    addInfoText();
    
    // Обновляем заголовок
    document.title = `SpeedCube - ${CURRENT_METHOD} Algorithms`;
});

console.log("window.CURRENT_METHOD")