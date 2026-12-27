// PWA Installation and Service Worker
let deferredPrompt;
let isAppInstalled = false;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('Service Worker registered successfully:', registration);
        
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('New version available! Refresh to update.');
            }
          });
        });
      })
      .catch(error => {
        console.log('Service Worker registration failed:', error);
      });
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  console.log('PWA install prompt triggered');
  e.preventDefault();
  deferredPrompt = e;
  
  if (!isAppInstalled) {
    showInstallPrompt();
  }
});

function showInstallPrompt() {
  const installPrompt = document.getElementById('installPrompt');
  const installBtn = document.getElementById('installBtn');
  const dismissBtn = document.getElementById('dismissBtn');
  
  if (installPrompt) {
    installPrompt.style.display = 'block';
    
    installBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log('Install prompt outcome:', outcome);
        
        if (outcome === 'accepted') {
          isAppInstalled = true;
          showToast('App installed successfully!');
        }
        
        deferredPrompt = null;
        installPrompt.style.display = 'none';
      }
    });
    
    dismissBtn.addEventListener('click', () => {
      installPrompt.style.display = 'none';
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
    isAppInstalled = true;
    console.log('App is running in standalone mode');
    
    const installPrompt = document.getElementById('installPrompt');
    if (installPrompt) {
      installPrompt.style.display = 'none';
    }
  }
});

const urlParams = new URLSearchParams(window.location.search);
const action = urlParams.get('action');

if (action === 'import') {
  window.addEventListener('load', () => {
    document.getElementById('fileInput').click();
  });
} else if (action === 'report') {
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (!insightsVisible) {
        toggleInsights();
      }
    }, 1000);
  });
}

let keypadVisible = false;
let activeInput = null;
let draggingTextBox = false;

let previewData = null;
let currentFileName = '';

let targetDepths = {};
let collarData = {};

let cachedImages = {
    gpsQuality: null,
    shift: null,
    drill: null,
    operator: null
};

let userComments = '';

document.getElementById('fileInput').addEventListener('change', handleFile, false);
document.getElementById('targetDepthInput').addEventListener('change', handleTargetDepthFile, false);
document.getElementById('loadProgressInput').addEventListener('change', loadProgress, false);
document.getElementById('saveProgressButton').addEventListener('click', saveProgress);
document.getElementById('saveAsButton').addEventListener('click', saveAsProgress);
document.getElementById('exportButton').addEventListener('click', exportToExcel);
document.getElementById('insightsButton').addEventListener('click', toggleInsights);
document.getElementById('toggleIdsButton').addEventListener('click', toggleIds);
document.getElementById('toggleLengthsButton').addEventListener('click', toggleLengths);
document.getElementById('fitViewButton').addEventListener('click', fitView);
document.getElementById('downloadPDFBtn').addEventListener('click', downloadPDF);
document.getElementById('benchmarkButton').addEventListener('click', openBenchmarkDialog);
document.getElementById('themeButton').addEventListener('click', toggleThemeDropdown);
document.getElementById('commentsButton').addEventListener('click', showCommentsDialog);

document.getElementById('tableViewButton').addEventListener('click', toggleTableView);
document.getElementById('addHoleButton').addEventListener('click', toggleHolePlacement);
document.getElementById('photosButton').addEventListener('click', openPhotosDialog);

document.getElementById('increasePointSizeButton').addEventListener('click', increasePointSize);
document.getElementById('decreasePointSizeButton').addEventListener('click', decreasePointSize);
document.getElementById('labelUpButton').addEventListener('click', moveLabelUp);
document.getElementById('labelDownButton').addEventListener('click', moveLabelDown);
document.getElementById('labelLeftButton').addEventListener('click', moveLabelLeft);
document.getElementById('labelRightButton').addEventListener('click', moveLabelRight);

document.getElementById('keypadToggle').addEventListener('click', toggleKeypad);
document.getElementById('keypadClose').addEventListener('click', hideKeypad);
document.getElementById('keypadClear').addEventListener('click', clearActiveInput);
document.getElementById('keypadDone').addEventListener('click', hideKeypad);
document.getElementById('keypadNext').addEventListener('click', focusNextTableCell);

document.querySelectorAll('.keypad-btn').forEach(btn => {
    btn.addEventListener('click', handleKeypadInput);
});

document.getElementById('applyBenchmarkButton').addEventListener('click', applyBenchmarks);
document.getElementById('cancelBenchmarkButton').addEventListener('click', closeBenchmarkDialog);
document.querySelector('.close').addEventListener('click', closeBenchmarkDialog);

document.getElementById('closePreview').addEventListener('click', closeDataPreview);
document.getElementById('cancelImportButton').addEventListener('click', closeDataPreview);
document.getElementById('confirmImportButton').addEventListener('click', confirmDataImport);

document.getElementById('closeComments').addEventListener('click', closeCommentsDialog);
document.getElementById('closeCommentsButton').addEventListener('click', closeCommentsDialog);
document.getElementById('saveCommentsButton').addEventListener('click', saveComments);

document.getElementById('fontFamily').addEventListener('change', applyFontFamily);
document.getElementById('fontSize').addEventListener('change', applyFontSize);
document.getElementById('fontColor').addEventListener('change', applyFontColor);
document.getElementById('boldBtn').addEventListener('click', () => document.execCommand('bold'));
document.getElementById('italicBtn').addEventListener('click', () => document.execCommand('italic'));
document.getElementById('underlineBtn').addEventListener('click', () => document.execCommand('underline'));
document.getElementById('bulletBtn').addEventListener('click', () => document.execCommand('insertUnorderedList'));
document.getElementById('numberBtn').addEventListener('click', () => document.execCommand('insertOrderedList'));

let dragDialog = document.getElementById('draggableDialog');
let dialogHeader = document.getElementById('dialogHeader');
setupDialogDrag(dragDialog, dialogHeader);

document.querySelectorAll('.theme-option').forEach(option => {
    option.addEventListener('click', function() {
        const theme = this.getAttribute('data-theme');
        changeTheme(theme);
        toggleThemeDropdown();
    });
});

document.addEventListener('click', function(event) {
    const themeDropdown = document.getElementById('themeDropdown');
    const themeButton = document.getElementById('themeButton');
    
    if (themeDropdown.style.display === 'block' && 
        !themeDropdown.contains(event.target) && 
        event.target !== themeButton && 
        !themeButton.contains(event.target)) {
        themeDropdown.style.display = 'none';
    }
});

document.getElementById('dataPreviewDialog').addEventListener('click', function(event) {
    if (event.target === this) {
        closeDataPreview();
    }
});

document.getElementById('commentsDialog').addEventListener('click', function(event) {
    if (event.target === this) {
        closeCommentsDialog();
    }
});

// Values the user records for each hole, in the order they are shown
const MEASUREMENTS = [
    { field: 'burden', label: 'Burden' },
    { field: 'spacing', label: 'Spacing' },
    { field: 'initialStemming', label: 'Initial Stemming' },
    { field: 'finalStemming', label: 'Final Stemming' },
    { field: 'length', label: 'Length' },
    { field: 'charge', label: 'Explosive Charge (kg)' }
];

function hasMeasurements(point) {
    return !!point && MEASUREMENTS.some(({ field }) => point[field] !== undefined);
}

const storedValues = {};
let burdenValue = 4.7;
let spacingValue = 5.2;
let initialStemmingValue = 3.2;
let finalStemmingValue = 3.2;
let burdenTolerance = 0.3;
let spacingTolerance = 0.3;
let initialStemmingTolerance = 0.3;
let finalStemmingTolerance = 0.3;
let lengthTolerance = 0.5;
let collarTolerance = 0.3;
let lengthValue = null;
let insightsVisible = false;
let idsVisible = false;
let lengthsVisible = false;
let myChart = null;
let chartData = null;
let jsonData = null;
let importedFileName = "QAQC";
let pointRadius = 7;
let labelOffsetX = 0;
let labelOffsetY = -20;
let currentFileHandle = null;
let currentTheme = "default";
let manualHoleColor = '#ff0000';

const themeColors = {
    default: {
        point: 'rgba(20, 30, 97, 0.95)',
        selected: 'rgba(0, 180, 180, 1.0)'
    },
    ocean: {
        point: 'rgba(15, 32, 39, 0.95)',
        selected: 'rgba(52, 152, 219, 1.0)'
    },
    sunset: {
        point: 'rgba(153, 51, 51, 0.95)',
        selected: 'rgba(255, 153, 102, 1.0)'
    },
    forest: {
        point: 'rgba(19, 78, 94, 0.95)',
        selected: 'rgba(113, 178, 128, 1.0)'
    },
    desert: {
        point: 'rgba(129, 97, 7, 0.95)',
        selected: 'rgba(244, 208, 63, 1.0)'
    },
    royal: {
        point: 'rgba(92, 37, 141, 0.95)',
        selected: 'rgba(155, 89, 182, 1.0)'
    },
    neon: {
        point: 'rgba(0, 0, 0, 0.95)',
        selected: 'rgba(0, 255, 255, 1.0)'
    },
    mint: {
        point: 'rgba(33, 147, 176, 0.95)',
        selected: 'rgba(109, 213, 237, 1.0)'
    },
    autumn: {
        point: 'rgba(142, 45, 226, 0.95)',
        selected: 'rgba(225, 168, 41, 1.0)'
    },
    night: {
        point: 'rgba(24, 24, 24, 0.95)',
        selected: 'rgba(66, 134, 244, 1.0)'
    }
};

function showCommentsDialog() {
    const dialog = document.getElementById('commentsDialog');
    const editor = document.getElementById('commentsEditor');
    
    editor.innerHTML = userComments;
    
    dialog.style.display = 'block';
}

function closeCommentsDialog() {
    const dialog = document.getElementById('commentsDialog');
    dialog.style.display = 'none';
}

function saveComments() {
    const editor = document.getElementById('commentsEditor');
    userComments = editor.innerHTML;
    saveToIndexedDB('userComments', userComments);
    
    showToast('Comments saved successfully!');
}

function applyFontFamily() {
    const fontFamily = document.getElementById('fontFamily').value;
    document.execCommand('fontName', false, fontFamily);
}

function applyFontSize() {
    const fontSize = document.getElementById('fontSize').value;
    document.execCommand('fontSize', false, '7');
    const fontElements = document.getElementById('commentsEditor').querySelectorAll('font[size="7"]');
    fontElements.forEach(element => {
        element.removeAttribute('size');
        element.style.fontSize = fontSize + 'pt';
    });
}

function applyFontColor() {
    const color = document.getElementById('fontColor').value;
    document.execCommand('foreColor', false, color);
}

function preloadImages() {
    const imageFiles = [
        { name: 'GPS_QUALITY.png', key: 'gpsQuality' },
        { name: 'SHIFT.png', key: 'shift' },
        { name: 'DRILL.png', key: 'drill' },
        { name: 'OPERATOR.png', key: 'operator' }
    ];
    
    imageFiles.forEach(imageFile => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        
        img.onload = function() {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                cachedImages[imageFile.key] = canvas.toDataURL('image/png');
                console.log(`Successfully loaded and cached: ${imageFile.name}`);
            } catch (error) {
                console.log(`Error caching ${imageFile.name}:`, error);
            }
        };
        
        img.onerror = function() {
            console.log(`Failed to preload: ${imageFile.name}`);
        };
        
        img.src = imageFile.name;
    });
}

window.addEventListener('load', preloadImages);

function loadImageAsBase64(imageName) {
    return new Promise((resolve, reject) => {
        const imageMap = {
            'GPS_QUALITY.png': 'gpsQuality',
            'SHIFT.png': 'shift',
            'DRILL.png': 'drill',
            'OPERATOR.png': 'operator'
        };
        
        const cacheKey = imageMap[imageName];
        
        if (cacheKey && cachedImages[cacheKey]) {
            console.log(`Using cached image: ${imageName}`);
            resolve(cachedImages[cacheKey]);
            return;
        }
        
        console.log(`Cached image not available for: ${imageName}, attempting to load...`);
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        
        img.onload = function() {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                const dataURL = canvas.toDataURL('image/png');
                
                if (cacheKey) {
                    cachedImages[cacheKey] = dataURL;
                }
                
                resolve(dataURL);
            } catch (error) {
                console.log('Error converting image to base64:', error);
                resolve(null);
            }
        };
        
        img.onerror = function() {
            console.log('Failed to load image:', imageName);
            resolve(null);
        };
        
        img.src = imageName;
    });
}

function handleTargetDepthFile(event) {
    const file = event.target.files[0];
    if (file) {
        showLoading(true);
        
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                let data;
                const fileExt = file.name.split('.').pop().toLowerCase();
                
                if (fileExt === 'csv' || fileExt === 'txt') {
                    const csvString = e.target.result;
                    const workbook = XLSX.read(csvString, { type: 'string' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                } else {
                    data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                }

                processTargetDepthData(data);
                
                showToast(`Target depths imported successfully! Found ${Object.keys(targetDepths).length} holes with collar data.`);
                
                updateChartColors();
                
            } catch (error) {
                console.error('Error processing target depth file:', error);
                showToast('Error processing target depth file. Please check the file format.');
            } finally {
                showLoading(false);
            }
        };
        
        reader.onerror = function() {
            showLoading(false);
            showToast('Error reading target depth file. Please try again.');
        };
        
        const fileExt = file.name.split('.').pop().toLowerCase();
        if (fileExt === 'csv' || fileExt === 'txt') {
            reader.readAsText(file);
        } else {
            reader.readAsArrayBuffer(file);
        }
    }
}

function processTargetDepthData(data) {
    targetDepths = {};
    collarData = {};
    
    for (let i = 5; i < data.length; i++) {
        const row = data[i];
        
        if (!row || row.length === 0 || row.every(cell => cell === undefined || cell === null || cell === '')) {
            console.log('Found blank row at index', i, '- stopping data processing (excluding redrills)');
            break;
        }
        
        if (row.length > 22) {
            const drill = row[3];
            const operator = row[5];
            const holeID = row[7];
            const drillTime = row[8];
            const planX = row[11];
            const planY = row[12];
            const actualX = row[14];
            const actualY = row[15];
            const offset = row[18];
            const sensorDepth = row[20];
            const targetDepth = row[21];
            const gpsQuality = row[22];
            
            if (holeID !== undefined && holeID !== null && holeID !== '' &&
                targetDepth !== undefined && targetDepth !== null && targetDepth !== '') {
                const holeIDStr = String(holeID).trim();
                const targetDepthNum = parseFloat(targetDepth);
                
                if (!isNaN(targetDepthNum)) {
                    targetDepths[holeIDStr] = targetDepthNum;
                }
                
                const planXNum = parseFloat(planX);
                const planYNum = parseFloat(planY);
                const actualXNum = parseFloat(actualX);
                const actualYNum = parseFloat(actualY);
                const offsetNum = parseFloat(offset);
                const sensorDepthNum = parseFloat(sensorDepth);
                
                if (!isNaN(planXNum) && !isNaN(planYNum) && !isNaN(actualXNum) && !isNaN(actualYNum)) {
                    collarData[holeIDStr] = {
                        planX: planXNum,
                        planY: planYNum,
                        actualX: actualXNum,
                        actualY: actualYNum,
                        targetDepth: targetDepthNum,
                        offset: !isNaN(offsetNum) ? offsetNum : 0,
                        gpsQuality: gpsQuality !== undefined ? String(gpsQuality).trim() : 'Unknown',
                        drillTime: drillTime,
                        drill: drill !== undefined ? String(drill).trim() : 'Unknown',
                        operator: operator !== undefined ? String(operator).trim() : 'Unknown',
                        sensorDepth: !isNaN(sensorDepthNum) ? sensorDepthNum : null
                    };
                }
            }
        }
    }
    
    console.log('Target depths loaded:', targetDepths);
    console.log('Collar data loaded (excluding redrills):', collarData);
}

function calculateCollarComplianceMetrics() {
    let total = 0, good = 0, sum = 0, max = -Infinity, min = Infinity;
    let between1and2 = 0, greaterThan2 = 0;
    
    Object.values(collarData).forEach(hole => {
        if (hole.offset !== undefined && !isNaN(hole.offset)) {
            total++;
            sum += hole.offset;
            if (hole.offset <= collarTolerance) good++;
            if (hole.offset > max) max = hole.offset;
            if (hole.offset < min) min = hole.offset;
            
            if (hole.offset > 1 && hole.offset <= 2) between1and2++;
            if (hole.offset > 2) greaterThan2++;
        }
    });
    
    return {
        total: total,
        good: good,
        avg: total > 0 ? sum / total : 0,
        max: max,
        min: min,
        compliance: total > 0 ? (good / total) * 100 : 0,
        between1and2: between1and2,
        greaterThan2: greaterThan2
    };
}

function getGPSQualityStats() {
    const gpsStats = {};
    let total = 0;
    
    Object.values(collarData).forEach(hole => {
        const quality = hole.gpsQuality || 'Unknown';
        if (!gpsStats[quality]) {
            gpsStats[quality] = 0;
        }
        gpsStats[quality]++;
        total++;
    });
    
    const result = [];
    for (const [quality, count] of Object.entries(gpsStats)) {
        result.push({
            quality: quality,
            count: count,
            percentage: total > 0 ? (count / total) * 100 : 0
        });
    }
    
    return result;
}

function getShift(drillTime) {
    if (!drillTime) return 'Unknown';
    
    let hour = 0;
    
    if (typeof drillTime === 'string') {
        const timeMatch = drillTime.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) {
            hour = parseInt(timeMatch[1]);
            if (drillTime.toLowerCase().includes('pm') && hour < 12) {
                hour += 12;
            }
        }
    } else if (typeof drillTime === 'number') {
        const fraction = drillTime - Math.floor(drillTime);
        hour = Math.floor(fraction * 24);
    }
    
    if (hour >= 6 && hour < 18) {
        return 'DAY';
    } else {
        return 'NIGHT';
    }
}

function getShiftStats() {
    const shiftStats = {
        'DAY': { total: 0, deviated: 0 },
        'NIGHT': { total: 0, deviated: 0 }
    };
    
    Object.values(collarData).forEach(hole => {
        const shift = getShift(hole.drillTime);
        if (shift !== 'Unknown' && shiftStats[shift]) {
            shiftStats[shift].total++;
            if (hole.offset > collarTolerance) {
                shiftStats[shift].deviated++;
            }
        }
    });
    
    const result = [];
    for (const [shift, stats] of Object.entries(shiftStats)) {
        const compliance = stats.total > 0 ? ((stats.total - stats.deviated) / stats.total) * 100 : 0;
        result.push({
            shift: shift,
            total: stats.total,
            deviated: stats.deviated,
            compliance: compliance
        });
    }
    
    return result;
}

function getDrillStats() {
    const drillStats = {};
    
    Object.values(collarData).forEach(hole => {
        const drill = hole.drill || 'Unknown';
        if (!drillStats[drill]) {
            drillStats[drill] = { total: 0, deviated: 0 };
        }
        drillStats[drill].total++;
        if (hole.offset > collarTolerance) {
            drillStats[drill].deviated++;
        }
    });
    
    const result = [];
    for (const [drill, stats] of Object.entries(drillStats)) {
        const compliance = stats.total > 0 ? ((stats.total - stats.deviated) / stats.total) * 100 : 0;
        result.push({
            drill: drill,
            total: stats.total,
            deviated: stats.deviated,
            compliance: compliance
        });
    }
    
    result.sort((a, b) => b.compliance - a.compliance);
    
    return result;
}

function truncateOperatorName(name) {
    if (!name) return name;
    const words = String(name).trim().split(/\s+/);
    return words.slice(0, 2).join(' ');
}

function getOperatorStats() {
    const operatorStats = {};
    
    Object.values(collarData).forEach(hole => {
        const operator = truncateOperatorName(hole.operator) || 'Unknown';
        const drill = hole.drill || 'Unknown';
        const key = `${operator}|${drill}`;
        
        if (!operatorStats[key]) {
            operatorStats[key] = {
                operator: operator,
                drill: drill,
                total: 0,
                deviated: 0
            };
        }
        operatorStats[key].total++;
        if (hole.offset > collarTolerance) {
            operatorStats[key].deviated++;
        }
    });
    
    const result = [];
    for (const stats of Object.values(operatorStats)) {
        const compliance = stats.total > 0 ? ((stats.total - stats.deviated) / stats.total) * 100 : 0;
        result.push({
            operator: stats.operator,
            drill: stats.drill,
            total: stats.total,
            deviated: stats.deviated,
            compliance: compliance
        });
    }
    
    result.sort((a, b) => b.compliance - a.compliance);
    
    return result;
}

function getOverdrillData() {
    const overdrills = [];
    
    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.length !== undefined && point.id) {
                const holeIDStr = String(point.id);
                const targetDepth = targetDepths[holeIDStr];
                const collar = collarData[holeIDStr];
                
                if (targetDepth !== undefined && !isNaN(targetDepth)) {
                    const dippedDepth = point.length;
                    const varianceTargetDipped = dippedDepth - targetDepth;
                    
                    if (varianceTargetDipped > 0) {
                        const sensorDepth = collar ? collar.sensorDepth : null;
                        const varianceTargetSensor = sensorDepth !== null ? sensorDepth - targetDepth : null;
                        
                        overdrills.push({
                            drill: collar ? collar.drill : 'Unknown',
                            operator: collar ? truncateOperatorName(collar.operator) : 'Unknown',
                            holeID: holeIDStr,
                            targetDepth: targetDepth,
                            plannedDepth: point.planLength || '-',
                            sensorDepth: sensorDepth !== null ? sensorDepth : '-',
                            dippedDepth: dippedDepth,
                            varianceTargetSensor: varianceTargetSensor,
                            varianceTargetDipped: varianceTargetDipped
                        });
                    }
                }
            }
        });
    });
    
    overdrills.sort((a, b) => b.varianceTargetDipped - a.varianceTargetDipped);
    
    return overdrills;
}

function getUnderdrillData() {
    const underdrills = [];
    
    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.length !== undefined && point.id) {
                const holeIDStr = String(point.id);
                const targetDepth = targetDepths[holeIDStr];
                const collar = collarData[holeIDStr];
                
                if (targetDepth !== undefined && !isNaN(targetDepth)) {
                    const dippedDepth = point.length;
                    const varianceTargetDipped = dippedDepth - targetDepth;
                    
                    if (varianceTargetDipped < 0) {
                        const sensorDepth = collar ? collar.sensorDepth : null;
                        const varianceTargetSensor = sensorDepth !== null ? sensorDepth - targetDepth : null;
                        
                        underdrills.push({
                            drill: collar ? collar.drill : 'Unknown',
                            operator: collar ? truncateOperatorName(collar.operator) : 'Unknown',
                            holeID: holeIDStr,
                            targetDepth: targetDepth,
                            plannedDepth: point.planLength || '-',
                            sensorDepth: sensorDepth !== null ? sensorDepth : '-',
                            dippedDepth: dippedDepth,
                            varianceTargetSensor: varianceTargetSensor,
                            varianceTargetDipped: varianceTargetDipped
                        });
                    }
                }
            }
        });
    });
    
    underdrills.sort((a, b) => a.varianceTargetDipped - b.varianceTargetDipped);
    
    return underdrills;
}

function handleFile(event) {
    const file = event.target.files[0];
    if (file) {
        showLoading(true);
        
        currentFileName = file.name.replace(/\.[^/.]+$/, "");
        
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                let data;
                const fileExt = file.name.split('.').pop().toLowerCase();
                
                if (fileExt === 'csv' || fileExt === 'txt') {
                    const csvString = e.target.result;
                    const workbook = XLSX.read(csvString, { type: 'string' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                } else {
                    data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                }

                previewData = data;
                showDataPreview(data);
                showLoading(false);
                
            } catch (error) {
                console.error('Error processing file:', error);
                showToast('Error processing file. Please check the file format.');
                showLoading(false);
            }
        };
        
        reader.onerror = function() {
            showLoading(false);
            showToast('Error reading file. Please try again.');
        };
        
        const fileExt = file.name.split('.').pop().toLowerCase();
        if (fileExt === 'csv' || fileExt === 'txt') {
            reader.readAsText(file);
        } else {
            reader.readAsArrayBuffer(file);
        }
    }
}

function showDataPreview(data) {
    const dialog = document.getElementById('dataPreviewDialog');
    const tableHead = document.getElementById('previewTableHead');
    const tableBody = document.getElementById('previewTableBody');
    const headerRowInput = document.getElementById('headerRowInput');
    
    tableHead.innerHTML = '';
    tableBody.innerHTML = '';
    
    headerRowInput.value = 7;
    
    const previewRows = Math.min(20, data.length);
    
    const maxCols = Math.max(...data.slice(0, previewRows).map(row => row.length));
    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th class="row-number">Row</th>';
    for (let i = 0; i < maxCols; i++) {
        const colLetter = String.fromCharCode(65 + i);
        headerRow.innerHTML += `<th>Col ${colLetter}</th>`;
    }
    tableHead.appendChild(headerRow);
    
    for (let i = 0; i < previewRows; i++) {
        const row = document.createElement('tr');
        row.innerHTML = `<td class="row-number">${i + 1}</td>`;
        
        for (let j = 0; j < maxCols; j++) {
            const cellValue = data[i] && data[i][j] !== undefined ? data[i][j] : '';
            row.innerHTML += `<td>${cellValue}</td>`;
        }
        
        tableBody.appendChild(row);
    }
    
    dialog.style.display = 'block';
}

function closeDataPreview() {
    const dialog = document.getElementById('dataPreviewDialog');
    dialog.style.display = 'none';
    previewData = null;
    
    document.getElementById('fileInput').value = '';
}

function confirmDataImport() {
    const headerRowInput = document.getElementById('headerRowInput');
    const headerRowNumber = parseInt(headerRowInput.value);
    
    if (!previewData || headerRowNumber < 1 || headerRowNumber > previewData.length) {
        showToast('Invalid header row number');
        return;
    }
    
    showLoading(true);
    
    const rowsToSkip = headerRowNumber - 1;
    const processedData = previewData.slice(rowsToSkip);
    const manualRows = getManualRowsToKeep(processedData);
    processedData.push(...manualRows.map(({ row }) => row));
    offerToClearNotes();
    
    jsonData = processedData;
    importedFileName = currentFileName;
    
    closeDataPreview();
    cancelHolePlacement();
    clearAllTextBoxes();
    plotData(processedData);
    manualRows.forEach(({ row }) => {
        const point = Object.values(storedValues[0]).find(p => p.id === row[0]);
        if (point) point.manual = true;
    });
    clearBoreholeLabels();
    closeMapSearch();
    if (tableVisible) renderTable();
    
    showToast(`Imported file: ${currentFileName} (Header at row ${headerRowNumber})`);
    
    showLoading(false);
}

function toggleKeypad() {
    if (keypadVisible) {
        hideKeypad();
    } else {
        showKeypad();
    }
}

function showKeypad() {
    const keypad = document.getElementById('customKeypad');
    const toggle = document.getElementById('keypadToggle');
    
    keypad.classList.add('show');
    toggle.classList.add('active');
    keypadVisible = true;
    fitTableAboveKeypad();
}

function hideKeypad() {
    const keypad = document.getElementById('customKeypad');
    const toggle = document.getElementById('keypadToggle');
    
    keypad.classList.remove('show');
    toggle.classList.remove('active');
    keypadVisible = false;
    fitTableAboveKeypad();
    
    if (activeInput) {
        activeInput.classList.remove('keypad-active');
        activeInput = null;
    }
}

function handleKeypadInput(event) {
    if (!activeInput) return;
    
    // currentTarget, so tapping the icon inside the delete button also counts
    const value = event.currentTarget.getAttribute('data-value');
    const action = event.currentTarget.getAttribute('data-action');
    
    if (action === 'delete') {
        activeInput.value = activeInput.value.slice(0, -1);
    } else if (value) {
        activeInput.value += value;
    }
    
    const changeEvent = new Event('change', { bubbles: true });
    activeInput.dispatchEvent(changeEvent);
}

function clearActiveInput() {
    if (!activeInput) return;
    
    activeInput.value = '';
    const changeEvent = new Event('change', { bubbles: true });
    activeInput.dispatchEvent(changeEvent);
}

function setupInputKeypadIntegration(input) {
    input.removeAttribute('readonly');
    input.setAttribute('inputmode', 'none');
    
    input.addEventListener('click', function(e) {
        e.preventDefault();
        setActiveInput(this);
        if (!keypadVisible) {
            showKeypad();
        }
        this.focus();
    });
    
    input.addEventListener('focus', function(e) {
        setActiveInput(this);
        if (!keypadVisible) {
            showKeypad();
        }
    });
    
    input.addEventListener('keydown', function(e) {
        const allowedKeys = ['Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
        
        if (!allowedKeys.includes(e.key) && e.key !== 'Backspace' && e.key !== 'Delete') {
            e.preventDefault();
        }
    });
    
    input.addEventListener('contextmenu', function(e) {
        e.preventDefault();
    });
}

function setActiveInput(input) {
    if (activeInput) {
        activeInput.classList.remove('keypad-active');
    }
    
    activeInput = input;
    activeInput.classList.add('keypad-active');
}

function setupTextBoxDrag(textBox) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;
    
    textBox.style.cursor = 'move';
    
    textBox.addEventListener('mousedown', startDrag);
    textBox.addEventListener('touchstart', startDrag);
    
    function startDrag(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' || draggingTextBox) {
            return;
        }
        
        isDragging = true;
        draggingTextBox = true;
        
        const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
        
        startX = clientX;
        startY = clientY;
        startLeft = parseInt(window.getComputedStyle(textBox).left);
        startTop = parseInt(window.getComputedStyle(textBox).top);
        
        document.addEventListener('mousemove', drag);
        document.addEventListener('touchmove', drag);
        document.addEventListener('mouseup', stopDrag);
        document.addEventListener('touchend', stopDrag);
        
        e.preventDefault();
    }
    
    function drag(e) {
        if (!isDragging) return;
        
        const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
        
        const deltaX = clientX - startX;
        const deltaY = clientY - startY;
        
        const newLeft = startLeft + deltaX;
        const newTop = startTop + deltaY;
        
        const maxLeft = window.innerWidth - textBox.offsetWidth;
        const maxTop = window.innerHeight - textBox.offsetHeight;
        
        textBox.style.left = Math.max(0, Math.min(newLeft, maxLeft)) + 'px';
        textBox.style.top = Math.max(0, Math.min(newTop, maxTop)) + 'px';
        
        e.preventDefault();
    }
    
    function stopDrag() {
        isDragging = false;
        draggingTextBox = false;
        
        document.removeEventListener('mousemove', drag);
        document.removeEventListener('touchmove', drag);
        document.removeEventListener('mouseup', stopDrag);
        document.removeEventListener('touchend', stopDrag);
    }
}

// Version 2: version 1 could be created without its store, so nothing was kept
function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('BSGuideDB', 2);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains('data')) {
                request.result.createObjectStore('data', { keyPath: 'id' });
            }
        };
        request.onsuccess = () => {
            request.result.onversionchange = () => request.result.close();
            resolve(request.result);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Database is open in another tab'));
    });
}

// Never rejects: failing to store a preference must not block saving a file
async function saveToIndexedDB(key, data) {
    try {
        const db = await openDatabase();
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(['data'], 'readwrite');
            transaction.objectStore('data').put({ id: key, data: data });
            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        }).finally(() => db.close());
    } catch (error) {
        console.log('Could not save to IndexedDB:', key, error);
    }
}

async function loadFromIndexedDB(key) {
    try {
        const db = await openDatabase();
        return await new Promise((resolve, reject) => {
            const request = db.transaction(['data'], 'readonly').objectStore('data').get(key);
            request.onsuccess = () => resolve(request.result ? request.result.data : null);
            request.onerror = () => reject(request.error);
        }).finally(() => db.close());
    } catch (error) {
        console.log('Could not load from IndexedDB:', key, error);
        return null;
    }
}

function setupDialogDrag(dragElement, headerElement) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    
    headerElement.onmousedown = dragMouseDown;
    
    function dragMouseDown(e) {
        e = e || window.event;
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }
    
    function elementDrag(e) {
        e = e || window.event;
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        dragElement.style.top = (dragElement.offsetTop - pos2) + "px";
        dragElement.style.left = (dragElement.offsetLeft - pos1) + "px";
    }
    
    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

function toggleThemeDropdown() {
    const dropdown = document.getElementById('themeDropdown');
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    
    const themeButton = document.getElementById('themeButton');
    const buttonRect = themeButton.getBoundingClientRect();
    
    dropdown.style.top = (buttonRect.bottom + 5) + 'px';
    dropdown.style.left = buttonRect.left + 'px';
}

function changeTheme(theme) {
    document.body.classList.remove(
        'default-theme-active',
        'ocean-theme-active',
        'sunset-theme-active',
        'forest-theme-active',
        'desert-theme-active',
        'royal-theme-active',
        'neon-theme-active',
        'mint-theme-active',
        'autumn-theme-active',
        'night-theme-active'
    );
    
    if (theme !== 'default') {
        document.body.classList.add(theme + '-theme-active');
    }
    
    currentTheme = theme;
    updateChartColors();
    
    // Save theme without blocking
    saveToIndexedDB('qaqcTheme', theme).catch(e => {
        console.log('Could not save theme preference');
    });
}

function updateChartColors() {
    if (!myChart) return;
    
    const themeColor = themeColors[currentTheme] || themeColors.default;
    const pointColor = themeColor.point;
    const pointColorSelected = themeColor.selected;
    
    myChart.data.datasets[0].backgroundColor = function(context) {
        const point = storedValues[0]?.[context.dataIndex];
        if (point?.manual) return manualHoleColor;
        const hasData = hasMeasurements(point);
        return hasData ? pointColorSelected : pointColor;
    };
    
    // Added holes keep their own colour, so a ring shows when they have data
    const needsRing = context => {
        const point = storedValues[0]?.[context.dataIndex];
        return !!point?.manual && hasMeasurements(point);
    };
    myChart.data.datasets[0].pointBorderColor = context => needsRing(context) ? pointColorSelected : 'transparent';
    myChart.data.datasets[0].pointBorderWidth = context => needsRing(context) ? 3 : 0;
    
    if (myChart.data.datasets.length > 1) {
        const redDotData = [];
        myChart.data.datasets[0].data.forEach(point => {
            const holeIDStr = String(point.id);
            if (targetDepths[holeIDStr] !== undefined) {
                redDotData.push({ x: point.x, y: point.y, id: point.id });
            }
        });
        myChart.data.datasets[1].data = redDotData;
    }
    
    myChart.update();
}

async function loadSavedTheme() {
    try {
        const savedTheme = await loadFromIndexedDB('qaqcTheme');
        if (savedTheme) {
            changeTheme(savedTheme);
            return;
        }
        
        const localTheme = localStorage.getItem('qaqcTheme');
        if (localTheme) {
            changeTheme(localTheme);
        }
    } catch (e) {
        console.log('Could not load theme preference');
    }
}

document.addEventListener('DOMContentLoaded', function() {
    loadSavedTheme();
    
    loadFromIndexedDB('manualHoleColor').then(color => {
        if (color) {
            manualHoleColor = color;
            updateChartColors();
        }
    });
    
    loadFromIndexedDB('userComments').then(comments => {
        if (comments) {
            userComments = comments;
        }
    }).catch(e => {
        console.log('Could not load comments');
    });
});

function openBenchmarkDialog() {
    document.getElementById('dialogBurdenInput').value = burdenValue;
    document.getElementById('dialogSpacingInput').value = spacingValue;
    document.getElementById('dialogInitialStemmingInput').value = initialStemmingValue;
    document.getElementById('dialogFinalStemmingInput').value = finalStemmingValue;
    document.getElementById('dialogBurdenToleranceInput').value = burdenTolerance;
    document.getElementById('dialogSpacingToleranceInput').value = spacingTolerance;
    document.getElementById('dialogInitialStemmingToleranceInput').value = initialStemmingTolerance;
    document.getElementById('dialogFinalStemmingToleranceInput').value = finalStemmingTolerance;
    document.getElementById('dialogLengthToleranceInput').value = lengthTolerance;
    document.getElementById('dialogCollarToleranceInput').value = collarTolerance;
    document.getElementById('dialogManualHoleColorInput').value = manualHoleColor;
    
    const dialog = document.getElementById('draggableDialog');
    dialog.style.top = '';
    dialog.style.left = '';
    
    document.getElementById('benchmarkDialog').style.display = 'block';
}

function closeBenchmarkDialog() {
    document.getElementById('benchmarkDialog').style.display = 'none';
}

function applyBenchmarks() {
    burdenValue = parseFloat(document.getElementById('dialogBurdenInput').value);
    spacingValue = parseFloat(document.getElementById('dialogSpacingInput').value);
    initialStemmingValue = parseFloat(document.getElementById('dialogInitialStemmingInput').value);
    finalStemmingValue = parseFloat(document.getElementById('dialogFinalStemmingInput').value);
    burdenTolerance = parseFloat(document.getElementById('dialogBurdenToleranceInput').value);
    spacingTolerance = parseFloat(document.getElementById('dialogSpacingToleranceInput').value);
    initialStemmingTolerance = parseFloat(document.getElementById('dialogInitialStemmingToleranceInput').value);
    finalStemmingTolerance = parseFloat(document.getElementById('dialogFinalStemmingToleranceInput').value);
    lengthTolerance = parseFloat(document.getElementById('dialogLengthToleranceInput').value);
    collarTolerance = parseFloat(document.getElementById('dialogCollarToleranceInput').value);
    manualHoleColor = document.getElementById('dialogManualHoleColorInput').value;
    saveToIndexedDB('manualHoleColor', manualHoleColor);
    updateChartColors();
    
    if (insightsVisible) {
        calculateInsights();
    }
    
    closeBenchmarkDialog();
    showToast("Benchmark settings updated successfully!");
}

function showLoading(show) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = show ? 'block' : 'none';
    }
}

function showToast(message) {
    let toast = document.querySelector('.toast-message');
    
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast-message';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function plotData(data) {
    const ids = [];
    const xValues = [];
    const yValues = [];
    const planLengths = [];

    for (let i = 1; i < data.length; i++) {
        ids.push(data[i][0]);
        xValues.push(data[i][1]);
        yValues.push(data[i][2]);
        planLengths.push(data[i][4] || null);
    }

    chartData = {
        ids: [...ids],
        xValues: [...xValues],
        yValues: [...yValues],
        planLengths: [...planLengths]
    };

    const bounds = getPatternBounds();

    const ctx = document.getElementById('myChart').getContext('2d');
    
    const themeColor = themeColors[currentTheme] || themeColors.default;
    
    if (myChart) {
        myChart.destroy();
    }
    
    const redDotData = [];
    xValues.forEach((x, index) => {
        const holeIDStr = String(ids[index]);
        if (targetDepths[holeIDStr] !== undefined) {
            redDotData.push({ x, y: yValues[index], id: ids[index] });
        }
    });
    
    myChart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Drill Holes',
                    data: xValues.map((x, index) => ({ x, y: yValues[index], id: ids[index] })),
                    borderColor: 'transparent',
                    backgroundColor: function(context) {
                        return themeColor.point;
                    },
                    pointRadius: pointRadius,
                    pointBorderWidth: 0,
                    order: 2
                },
                {
                    label: 'Target Depth Available',
                    data: redDotData,
                    borderColor: 'transparent',
                    backgroundColor: 'rgba(255, 0, 0, 0.8)',
                    pointRadius: 3,
                    pointBorderWidth: 0,
                    order: 1
                }
            ]
        },
        plugins: [{ id: 'placementPin', afterRender: () => { positionPlacementPin(); positionFoundRing(); } }],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onResize: () => requestAnimationFrame(updateLabelsIfVisible),
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        title: function (tooltipItems) {
                            return `ID: ${tooltipItems[0].raw.id}`;
                        }
                    }
                },
                zoom: {
                    pan: {
                        enabled: true,
                        mode: 'xy',
                        onPan: updateLabelsOnZoom
                    },
                    zoom: {
                        wheel: {
                            enabled: true
                        },
                        pinch: {
                            enabled: true
                        },
                        mode: 'xy',
                        onZoom: updateLabelsOnZoom
                    }
                }
            },
            onClick: function (evt, elements) {
                if (placement) return;
                if (elements && elements.length > 0) {
                    const datasetIndex = elements[0].datasetIndex;
                    const clickedIndex = elements[0].index;
                    
                    if (datasetIndex === 1) {
                        const redDotId = myChart.data.datasets[1].data[clickedIndex].id;
                        
                        const mainDatasetIndex = myChart.data.datasets[0].data.findIndex(
                            point => point.id === redDotId
                        );
                        
                        if (mainDatasetIndex !== -1) {
                            const canvasPosition = Chart.helpers.getRelativePosition(evt, myChart);
                            showTextBox(canvasPosition, 0, mainDatasetIndex);
                        }
                    }
                    else if (datasetIndex === 0) {
                        const canvasPosition = Chart.helpers.getRelativePosition(evt, myChart);
                        showTextBox(canvasPosition, datasetIndex, clickedIndex);
                    }
                }
            },
            scales: {
                x: {
                    display: false,
                    min: bounds.x.min,
                    max: bounds.x.max
                },
                y: {
                    display: false,
                    min: bounds.y.min,
                    max: bounds.y.max
                }
            }
        }
    });

    const oldStoredValues = {...storedValues[0]};
    
    storedValues[0] = {};
    
    ids.forEach((id, index) => {
        storedValues[0][index] = { 
            id: id,
            planLength: planLengths[index],
            x: xValues[index],
            y: yValues[index]
        };
        
        const oldPoint = oldStoredValues[index]?.id === id
            ? oldStoredValues[index]
            : Object.values(oldStoredValues).find(point => point.id === id);
        if (oldPoint) {
            MEASUREMENTS.forEach(({ field }) => {
                if (oldPoint[field] !== undefined) storedValues[0][index][field] = oldPoint[field];
            });
            if (oldPoint.manual) storedValues[0][index].manual = true;
        }
    });
    
    updateChartColors();
    updateLabelsIfVisible();
}

function updateLabelsOnZoom() {
    updateLabelsIfVisible();
}

function updateLabelsIfVisible() {
    if (idsVisible) {
        displayBoreholeIds();
    }
    
    if (lengthsVisible) {
        displayBoreholeLengths();
    }
}

function showTextBox(position, datasetIndex, index) {
    const existingTextBox = document.getElementById(`text-box-${index}`);
    if (existingTextBox) {
        existingTextBox.parentNode.removeChild(existingTextBox);
    }

    const canvas = document.getElementById('myChart');
    const canvasRect = canvas.getBoundingClientRect();
    
    const screenX = position.x + canvasRect.left;
    const screenY = position.y + canvasRect.top;

    const textBox = document.createElement('div');
    textBox.className = 'text-box';
    textBox.id = `text-box-${index}`;
    textBox.style.left = `${screenX}px`;
    textBox.style.top = `${screenY - 120}px`;

    const closeButton = document.createElement('button');
    closeButton.textContent = 'X';
    closeButton.className = 'close-button';
    closeButton.onclick = function () {
        document.querySelector('.container').removeChild(textBox);
    };

    const point = storedValues[datasetIndex]?.[index] || {};
    const planLengthVal = storedValues[datasetIndex]?.[index]?.planLength || '';
    
    const holeID = storedValues[datasetIndex]?.[index]?.id;
    const targetDepthVal = (holeID && targetDepths[String(holeID)]) ? targetDepths[String(holeID)] : '-';

    textBox.innerHTML = `
        <div class="text-box-title"></div>
        ${MEASUREMENTS.map(({ field, label }) => `
        <label class="text-box-row">${label}
            <input type="text" data-field="${field}" value="${point[field] ?? ''}" onchange="updateStoredValue(${datasetIndex}, ${index}, '${field}', this.value)" />
        </label>`).join('')}
        <p style="margin: 5px 0; font-size: 12px;">Plan Length: ${planLengthVal || '-'}</p>
        <p style="margin: 5px 0; font-size: 12px; font-weight: bold; color: #1a2980;">Target Depth: ${typeof targetDepthVal === 'number' ? targetDepthVal.toFixed(1) : targetDepthVal}</p>
    `;

    textBox.querySelector('.text-box-title').textContent = `Hole ${holeID ?? ''}`;
    if (point.manual) {
        textBox.appendChild(createManualHoleActions(index));
    }
    textBox.appendChild(closeButton);
    document.querySelector('.container').appendChild(textBox);
    keepInViewport(textBox);
    
    textBox.querySelectorAll('input').forEach(input => {
        setupInputKeypadIntegration(input);
    });
    
    setupTextBoxDrag(textBox);
}

function updateStoredValue(datasetIndex, index, field, value) {
    if (!storedValues[datasetIndex]) {
        storedValues[datasetIndex] = {};
    }
    if (!storedValues[datasetIndex][index]) {
        storedValues[datasetIndex][index] = { id: `ID-${index + 1}` };
    }
    
    const numericValue = parseFloat(value);
    
    if (value === '' || value === null || value === undefined || isNaN(numericValue)) {
        delete storedValues[datasetIndex][index][field];
    } else {
        storedValues[datasetIndex][index][field] = numericValue;
    }
    
    // The map is hidden behind the table, and is refreshed when the table closes
    if (!tableVisible) updateChartColors();
}

function toggleInsights() {
    const insightsButton = document.getElementById('insightsButton');
    const complianceContainer = document.getElementById('complianceContainer');
    
    insightsButton.classList.toggle('active');
    
    insightsVisible = !insightsVisible;
    
    if (insightsVisible) {
        calculateInsights();
        complianceContainer.style.display = 'block';
    } else {
        complianceContainer.style.display = 'none';
    }
}

function toggleIds() {
    const toggleIdsButton = document.getElementById('toggleIdsButton');
    
    toggleIdsButton.classList.toggle('active');
    
    idsVisible = !idsVisible;
    
    if (idsVisible) {
        displayBoreholeIds();
    } else {
        removeBoreholeIds();
    }
}

function toggleLengths() {
    const toggleLengthsButton = document.getElementById('toggleLengthsButton');
    
    toggleLengthsButton.classList.toggle('active');
    
    lengthsVisible = !lengthsVisible;
    
    if (lengthsVisible) {
        displayBoreholeLengths();
    } else {
        removeBoreholeLengths();
    }
}

function fitView() {
    if (myChart && chartData) {
        myChart.resetZoom('none');
        applyPatternBounds();
        updateLabelsIfVisible();
    }
}

function clearBoreholeLabels() {
    removeBoreholeIds();
    removeBoreholeLengths();
    
    document.getElementById('toggleIdsButton').classList.remove('active');
    document.getElementById('toggleLengthsButton').classList.remove('active');
    idsVisible = false;
    lengthsVisible = false;
}

function removeBoreholeIds() {
    const container = document.querySelector('.container');
    const idElements = container.querySelectorAll('.borehole-id');
    
    idElements.forEach(element => {
        container.removeChild(element);
    });
}

function removeBoreholeLengths() {
    const container = document.querySelector('.container');
    const lengthElements = container.querySelectorAll('.borehole-length');
    
    lengthElements.forEach(element => {
        container.removeChild(element);
    });
}

function displayBoreholeIds() {
    removeBoreholeIds();
    
    if (!myChart) return;
    
    const container = document.querySelector('.container');
    const chartArea = myChart.chartArea;
    
    const xScale = myChart.scales.x;
    const yScale = myChart.scales.y;
    
    Object.values(storedValues[0] || {}).forEach(point => {
        if (!point.id) return;
        
        const x = xScale.getPixelForValue(point.x);
        const y = yScale.getPixelForValue(point.y);
        
        if (x >= chartArea.left && x <= chartArea.right && 
            y >= chartArea.top && y <= chartArea.bottom) {
            
            const label = document.createElement('div');
            label.className = 'borehole-id';
            label.textContent = point.id;
            label.style.left = `${x + labelOffsetX}px`;
            label.style.top = `${y + labelOffsetY}px`;
            
            container.appendChild(label);
        }
    });
}

function displayBoreholeLengths() {
    removeBoreholeLengths();
    
    if (!myChart) return;
    
    const container = document.querySelector('.container');
    const chartArea = myChart.chartArea;
    
    const xScale = myChart.scales.x;
    const yScale = myChart.scales.y;
    
    Object.values(storedValues[0] || {}).forEach(point => {
        const lengthValue = point.length !== undefined ? point.length : point.planLength;
        if (lengthValue === undefined || lengthValue === null) return;
        
        const x = xScale.getPixelForValue(point.x);
        const y = yScale.getPixelForValue(point.y);
        
        if (x >= chartArea.left && x <= chartArea.right && 
            y >= chartArea.top && y <= chartArea.bottom) {
            
            const label = document.createElement('div');
            label.className = 'borehole-length';
            label.textContent = lengthValue.toFixed(1);
            
            label.style.left = `${x + labelOffsetX}px`;
            label.style.top = `${y + labelOffsetY + 3}px`;
            
            container.appendChild(label);
        }
    });
}

function increasePointSize() {
    if (pointRadius < 20) {
        pointRadius += 1;
        updatePointSize();
    }
}

function decreasePointSize() {
    if (pointRadius > 3) {
        pointRadius -= 1;
        updatePointSize();
    }
}

function updatePointSize() {
    if (myChart) {
        myChart.data.datasets[0].pointRadius = pointRadius;
        myChart.update();
    }
}

function moveLabelUp() {
    labelOffsetY -= 5;
    updateLabelPositions();
}

function moveLabelDown() {
    labelOffsetY += 5;
    updateLabelPositions();
}

function moveLabelLeft() {
    labelOffsetX -= 5;
    updateLabelPositions();
}

function moveLabelRight() {
    labelOffsetX += 5;
    updateLabelPositions();
}

function updateLabelPositions() {
    updateLabelsIfVisible();
}

function formatComplianceValue(value) {
    const formattedValue = value.toFixed(1);
    if (value < 80) {
        return `<span class="red">${formattedValue}%</span>`;
    } else {
        return `<span class="green">${formattedValue}%</span>`;
    }
}

function calculateInsights() {
    let totalBurden = 0, sumBurden = 0, goodBurden = 0, maxBurden = -Infinity, minBurden = Infinity, aboveBurden = 0, belowBurden = 0;
    let totalSpacing = 0, sumSpacing = 0, goodSpacing = 0, maxSpacing = -Infinity, minSpacing = Infinity, aboveSpacing = 0, belowSpacing = 0;

    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.burden !== undefined) {
                totalBurden++;
                sumBurden += point.burden;
                if (Math.abs(point.burden - burdenValue) <= burdenTolerance) goodBurden++;
                if (point.burden > maxBurden) maxBurden = point.burden;
                if (point.burden < minBurden) minBurden = point.burden;
                if (point.burden > burdenValue + burdenTolerance) aboveBurden++;
                if (point.burden < burdenValue - burdenTolerance) belowBurden++;
            }
            if (point.spacing !== undefined) {
                totalSpacing++;
                sumSpacing += point.spacing;
                if (Math.abs(point.spacing - spacingValue) <= spacingTolerance) goodSpacing++;
                if (point.spacing > maxSpacing) maxSpacing = point.spacing;
                if (point.spacing < minSpacing) minSpacing = point.spacing;
                if (point.spacing > spacingValue + spacingTolerance) aboveSpacing++;
                if (point.spacing < spacingValue - spacingTolerance) belowSpacing++;
            }
        });
    });

    const burdenCompliance = totalBurden > 0 ? (goodBurden / totalBurden) * 100 : 0;
    const spacingCompliance = totalSpacing > 0 ? (goodSpacing / totalSpacing) * 100 : 0;

    const avgBurden = totalBurden > 0 ? (sumBurden / totalBurden) : 0;
    const avgSpacing = totalSpacing > 0 ? (sumSpacing / totalSpacing) : 0;

    const formatValue = (value) => {
        if (value === Infinity || value === -Infinity) return 'N/A';
        return value.toFixed(1);
    };

    const burdenInfo = `
<strong>BURDEN</strong><br>
Compliance: ${formatComplianceValue(burdenCompliance)}<br>
Measurements: ${totalBurden}<br>
Average: ${formatValue(avgBurden)}<br>
Max: ${formatValue(maxBurden)}<br>
Min: ${formatValue(minBurden)}<br>
Over burden: ${aboveBurden}<br>
Under burden: ${belowBurden}<br><br>
`;

    const spacingInfo = `
<strong>SPACING</strong><br>
Compliance: ${formatComplianceValue(spacingCompliance)}<br>
Measurements: ${totalSpacing}<br>
Average: ${formatValue(avgSpacing)}<br>
Max: ${formatValue(maxSpacing)}<br>
Min: ${formatValue(minSpacing)}<br>
Over spacing: ${aboveSpacing}<br>
Under spacing: ${belowSpacing}<br><br>
`;

    const stemmingInfo = [
        ['INITIAL STEMMING', 'initialStemming', initialStemmingValue, initialStemmingTolerance],
        ['FINAL STEMMING', 'finalStemming', finalStemmingValue, finalStemmingTolerance]
    ].map(([title, field, target, tolerance]) => {
        const metrics = calculateMetrics(field, target, tolerance);
        return `
<strong>${title}</strong><br>
Compliance: ${formatComplianceValue(metrics.compliance)}<br>
Measurements: ${metrics.total}<br>
Average: ${formatValue(metrics.avg)}<br>
Max: ${formatValue(metrics.max)}<br>
Min: ${formatValue(metrics.min)}<br>
Above ${(target + tolerance).toFixed(1)}: ${metrics.above}<br>
Below ${(target - tolerance).toFixed(1)}: ${metrics.below}<br><br>
`;
    }).join('');

    const chargeMetrics = calculateMetrics('charge', 0, Infinity);
    const chargeInfo = `
<strong>EXPLOSIVE CHARGE (kg)</strong><br>
Measurements: ${chargeMetrics.total}<br>
Total: ${formatValue(chargeMetrics.sum)}<br>
Average: ${formatValue(chargeMetrics.avg)}<br>
Max: ${formatValue(chargeMetrics.max)}<br>
Min: ${formatValue(chargeMetrics.min)}<br>
`;

    const targetMetrics = calculateMetricsForLength();
    const planMetrics = calculateMetricsForPlanLength();

    const lengthTargetInfo = `
<strong>LENGTH (vs Target Depth)</strong><br>
Compliance: ${formatComplianceValue(targetMetrics.compliance)}<br>
Measurements: ${targetMetrics.total}<br>
Average: ${formatValue(targetMetrics.avg)}<br>
Max: ${formatValue(targetMetrics.max)}<br>
Min: ${formatValue(targetMetrics.min)}<br>
Overdrill: ${targetMetrics.above}<br>
Underdrill: ${targetMetrics.below}<br><br>
`;

    const lengthPlanInfo = `
<strong>LENGTH (vs Plan Length)</strong><br>
Compliance: ${formatComplianceValue(planMetrics.compliance)}<br>
Measurements: ${planMetrics.total}<br>
Average: ${formatValue(planMetrics.avg)}<br>
Max: ${formatValue(planMetrics.max)}<br>
Min: ${formatValue(planMetrics.min)}<br>
Overdrill: ${planMetrics.above}<br>
Underdrill: ${planMetrics.below}<br><br>
`;

    const fullInsights = burdenInfo + spacingInfo + stemmingInfo + lengthTargetInfo + lengthPlanInfo + chargeInfo;

    document.getElementById('burdenCompliance').innerHTML = fullInsights;
    document.getElementById('spacingCompliance').innerHTML = '';
}

function exportToExcel() {
    const worksheetData = [['ID', ...MEASUREMENTS.map(({ label }) => label), 'Plan Length', 'Target Depth']];
    let hasData = false;

    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (hasMeasurements(point)) {
                
                const holeIDStr = String(point.id);
                const targetDepth = targetDepths[holeIDStr];
                
                worksheetData.push([
                    point.id || '',
                    ...MEASUREMENTS.map(({ field }) => point[field] !== undefined ? point[field] : ''),
                    point.planLength || '',
                    targetDepth !== undefined ? targetDepth : '-'
                ]);
                hasData = true;
            }
        });
    });

    if (!hasData) {
        alert('No drill hole data to export. Please enter data for at least one drill hole.');
        return;
    }

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

    const exportFilename = `${importedFileName}_qaqc.xlsx`;
    XLSX.writeFile(workbook, exportFilename);
}

function updateAllTextBoxValues() {
    const textBoxes = document.querySelectorAll('.text-box');
    textBoxes.forEach(textBox => {
        const inputs = textBox.querySelectorAll('input');
        const textBoxId = textBox.id;
        if (textBoxId && textBoxId.startsWith('text-box-')) {
            const index = parseInt(textBoxId.replace('text-box-', ''));
            
            inputs.forEach(input => {
                if (input.dataset.field && input.value) {
                    updateStoredValue(0, index, input.dataset.field, input.value);
                }
            });
        }
    });
}

function createProgressDataObject() {
    return {
        storedValues: storedValues,
        burdenValue: burdenValue,
        spacingValue: spacingValue,
        initialStemmingValue: initialStemmingValue,
        finalStemmingValue: finalStemmingValue,
        burdenTolerance: burdenTolerance,
        spacingTolerance: spacingTolerance,
        initialStemmingTolerance: initialStemmingTolerance,
        finalStemmingTolerance: finalStemmingTolerance,
        lengthTolerance: lengthTolerance,
        collarTolerance: collarTolerance,
        jsonData: jsonData,
        importedFileName: importedFileName,
        insightsVisible: insightsVisible,
        idsVisible: idsVisible,
        lengthsVisible: lengthsVisible,
        chartData: chartData,
        pointRadius: pointRadius,
        labelOffsetX: labelOffsetX,
        labelOffsetY: labelOffsetY,
        theme: currentTheme,
        manualHoleColor: manualHoleColor,
        targetDepths: targetDepths,
        collarData: collarData,
        userComments: userComments,
        photos: photos
    };
}

function downloadFallback(blob, filename) {
    try {
        const downloadLink = document.createElement('a');
        downloadLink.href = URL.createObjectURL(blob);
        downloadLink.download = filename;
        
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        
        // Clean up the URL object
        setTimeout(() => URL.revokeObjectURL(downloadLink.href), 100);
    } catch (error) {
        console.error('Download fallback error:', error);
        showToast('Error downloading file. Please try again.');
    }
}

// FIXED: Save Progress function with proper error handling
async function saveProgress() {
    console.log('Save Progress clicked');
    
    // Check if there's data to save
    if (Object.keys(storedValues).length === 0 && !jsonData && photos.length === 0) {
        showToast("No data to save. Please import data or add values first.");
        return;
    }
    
    try {
        showLoading(true);
        
        // Update all text box values
        updateAllTextBoxValues();
        
        // Try to save comments to IndexedDB (don't block if it fails)
        try {
            await saveToIndexedDB('userComments', userComments);
        } catch (e) {
            console.log('Could not save comments to IndexedDB:', e);
        }
        
        // Create progress data
        const progressData = createProgressDataObject();
        const jsonString = JSON.stringify(progressData);
        const blob = new Blob([jsonString], {type: 'application/json'});
        
        // Try to save to existing file if we have a handle
        if (currentFileHandle) {
            try {
                const writable = await currentFileHandle.createWritable();
                await writable.write(blob);
                await writable.close();
                
                showLoading(false);
                showToast("File updated successfully!");
                return;
            } catch (err) {
                console.log("Error saving to existing file:", err);
                currentFileHandle = null;
                // Continue to Save As
            }
        }
        
        // If no handle or error, do Save As
        showLoading(false);
        await saveAsProgress();
        
    } catch (err) {
        console.error("Error in save operation:", err);
        showLoading(false);
        showToast("Error saving file. Please try again.");
    }
}

// FIXED: Save As Progress function with proper error handling
async function saveAsProgress() {
    console.log('Save As Progress clicked');
    
    // Check if there's data to save
    if (Object.keys(storedValues).length === 0 && !jsonData && photos.length === 0) {
        showToast("No data to save. Please import data or add values first.");
        return;
    }
    
    try {
        showLoading(true);
        
        // Update all text box values
        updateAllTextBoxValues();
        
        // Try to save comments to IndexedDB (don't block if it fails)
        try {
            await saveToIndexedDB('userComments', userComments);
        } catch (e) {
            console.log('Could not save comments to IndexedDB:', e);
        }
        
        // Create progress data
        const progressData = createProgressDataObject();
        const jsonString = JSON.stringify(progressData);
        const blob = new Blob([jsonString], {type: 'application/json'});
        
        // Try File System Access API if supported
        if ('showSaveFilePicker' in window) {
            try {
                const fileHandle = await window.showSaveFilePicker({
                    suggestedName: `${importedFileName || 'QAQC'}.rah`,
                    types: [{
                        description: 'QAQC Progress File',
                        accept: {'application/json': ['.rah']}
                    }]
                });
                
                currentFileHandle = fileHandle;
                
                const writable = await fileHandle.createWritable();
                await writable.write(blob);
                await writable.close();
                
                showLoading(false);
                showToast("Progress saved successfully!");
                return;
            } catch (err) {
                // User cancelled or error occurred
                if (err.name === 'AbortError') {
                    showLoading(false);
                    return; // User cancelled, don't show error
                }
                console.log('File System Access API error:', err);
                // Fall through to download fallback
            }
        }
        
        // Use download fallback
        downloadFallback(blob, `${importedFileName || 'QAQC'}.rah`);
        showLoading(false);
        showToast("Progress saved to Downloads folder.");
        
    } catch (err) {
        console.error("Error in save as operation:", err);
        
        // Last resort: try download fallback
        try {
            const progressData = createProgressDataObject();
            const jsonString = JSON.stringify(progressData);
            const blob = new Blob([jsonString], {type: 'application/json'});
            downloadFallback(blob, `${importedFileName || 'QAQC'}.rah`);
            showLoading(false);
            showToast("Progress saved to Downloads folder.");
        } catch (fallbackErr) {
            console.error("Download fallback also failed:", fallbackErr);
            showLoading(false);
            showToast("Error saving file. Please try again.");
        }
    }
}

async function loadProgress(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    showLoading(true);
    
    try {
        if ('getAsFileSystemHandle' in DataTransferItem.prototype) {
            const item = event.dataTransfer?.items[0];
            if (item) {
                const handle = await item.getAsFileSystemHandle();
                if (handle.kind === 'file') {
                    currentFileHandle = handle;
                }
            }
        }
    } catch (err) {
        console.log("Could not get file handle:", err);
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const progressData = JSON.parse(e.target.result);
            
            cancelHolePlacement();
            closeMapSearch();
            clearAllTextBoxes();
            
            Object.assign(storedValues, progressData.storedValues);
            migrateOldStemming(storedValues);
            
            burdenValue = progressData.burdenValue || 4.7;
            spacingValue = progressData.spacingValue || 5.2;
            // Files saved before stemming was split hold a single stemming benchmark
            initialStemmingValue = progressData.initialStemmingValue || progressData.stemmingValue || 3.2;
            finalStemmingValue = progressData.finalStemmingValue || progressData.stemmingValue || 3.2;
            
            if (progressData.burdenTolerance !== undefined) burdenTolerance = progressData.burdenTolerance;
            if (progressData.spacingTolerance !== undefined) spacingTolerance = progressData.spacingTolerance;
            initialStemmingTolerance = progressData.initialStemmingTolerance ?? progressData.stemmingTolerance ?? initialStemmingTolerance;
            finalStemmingTolerance = progressData.finalStemmingTolerance ?? progressData.stemmingTolerance ?? finalStemmingTolerance;
            if (progressData.lengthTolerance !== undefined) lengthTolerance = progressData.lengthTolerance;
            if (progressData.collarTolerance !== undefined) collarTolerance = progressData.collarTolerance;
            
            importedFileName = progressData.importedFileName || 'QAQC';
            
            jsonData = progressData.jsonData;
            
            if (progressData.chartData) {
                chartData = progressData.chartData;
            }
            
            if (progressData.pointRadius !== undefined) {
                pointRadius = progressData.pointRadius;
            }
            
            if (progressData.labelOffsetX !== undefined) {
                labelOffsetX = progressData.labelOffsetX;
            }
            
            if (progressData.labelOffsetY !== undefined) {
                labelOffsetY = progressData.labelOffsetY;
            }
            
            if (progressData.manualHoleColor) {
                manualHoleColor = progressData.manualHoleColor;
            }
            
            if (progressData.theme) {
                changeTheme(progressData.theme);
            }
            
            if (progressData.targetDepths) {
                targetDepths = progressData.targetDepths;
            }
            
            if (progressData.collarData) {
                collarData = progressData.collarData;
            }
            
            userComments = progressData.userComments || '';
            saveToIndexedDB('userComments', userComments);
            
            photos = Array.isArray(progressData.photos) ? progressData.photos : [];
            
            if (jsonData) {
                plotData(jsonData);
                updatePointSize();
            }
            
            if (tableVisible) renderTable();
            
            updateChartColors();
            
            if (progressData.insightsVisible) {
                insightsVisible = true;
                document.getElementById('insightsButton').classList.add('active');
                
                calculateInsights();
                document.getElementById('complianceContainer').style.display = 'block';
            }
            
            if (progressData.idsVisible) {
                idsVisible = true;
                document.getElementById('toggleIdsButton').classList.add('active');
                displayBoreholeIds();
            }
            
            if (progressData.lengthsVisible) {
                lengthsVisible = true;
                document.getElementById('toggleLengthsButton').classList.add('active');
                displayBoreholeLengths();
            }
            
            showToast("Progress loaded successfully!");
        } catch (error) {
            console.error("Error loading progress file:", error);
            showToast("Error loading progress file. The file may be corrupted.");
        } finally {
            showLoading(false);
        }
    };
    
    reader.onerror = function() {
        showLoading(false);
        showToast("Error reading progress file. Please try again.");
    };
    
    reader.readAsText(file);
}

function clearAllTextBoxes() {
    const textBoxes = document.querySelectorAll('.text-box');
    textBoxes.forEach(textBox => {
        if (textBox.parentNode) {
            textBox.parentNode.removeChild(textBox);
        }
    });
}

function calculateMetrics(paramName, targetValue, tolerance) {
    let total = 0, good = 0, sum = 0, max = -Infinity, min = Infinity;
    let above = 0, below = 0;
    
    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point[paramName] !== undefined) {
                total++;
                sum += point[paramName];
                if (Math.abs(point[paramName] - targetValue) <= tolerance) good++;
                if (point[paramName] > max) max = point[paramName];
                if (point[paramName] < min) min = point[paramName];
                if (point[paramName] > targetValue + tolerance) above++;
                if (point[paramName] < targetValue - tolerance) below++;
            }
        });
    });
    
    return {
        total: total,
        good: good,
        sum: sum,
        avg: total > 0 ? sum / total : 0,
        max: max,
        min: min,
        above: above,
        below: below,
        compliance: total > 0 ? (good / total) * 100 : 0
    };
}

function calculateMetricsForLength() {
    let total = 0, good = 0, sum = 0, max = -Infinity, min = Infinity;
    let above = 0, below = 0;
    
    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.length !== undefined && point.id) {
                const holeIDStr = String(point.id);
                const targetDepth = targetDepths[holeIDStr];
                
                if (targetDepth !== undefined && !isNaN(targetDepth)) {
                    total++;
                    sum += point.length;
                    if (Math.abs(point.length - targetDepth) <= lengthTolerance) good++;
                    if (point.length > max) max = point.length;
                    if (point.length < min) min = point.length;
                    if (point.length > targetDepth + lengthTolerance) above++;
                    if (point.length < targetDepth - lengthTolerance) below++;
                }
            }
        });
    });
    
    return {
        total: total,
        good: good,
        sum: sum,
        avg: total > 0 ? sum / total : 0,
        max: max,
        min: min,
        above: above,
        below: below,
        compliance: total > 0 ? (good / total) * 100 : 0
    };
}

function calculateMetricsForPlanLength() {
    let total = 0, good = 0, sum = 0, max = -Infinity, min = Infinity;
    let above = 0, below = 0;
    
    Object.values(storedValues).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.length !== undefined && point.planLength !== undefined && 
                point.planLength !== null && !isNaN(point.planLength)) {
                total++;
                sum += point.length;
                if (Math.abs(point.length - point.planLength) <= lengthTolerance) good++;
                if (point.length > max) max = point.length;
                if (point.length < min) min = point.length;
                if (point.length > point.planLength + lengthTolerance) above++;
                if (point.length < point.planLength - lengthTolerance) below++;
            }
        });
    });
    
    return {
        total: total,
        good: good,
        sum: sum,
        avg: total > 0 ? sum / total : 0,
        max: max,
        min: min,
        above: above,
        below: below,
        compliance: total > 0 ? (good / total) * 100 : 0
    };
}

// PDF Generation Functions - keeping your existing PDF code
// (All your existing PDF generation functions remain the same)

function drawCollarPlotOnPDF(doc, x, y, width, height, patternName) {
    if (Object.keys(collarData).length === 0) {
        return;
    }
    
    const planPoints = [];
    const actualPoints = [];
    
    Object.entries(collarData).forEach(([holeID, coords]) => {
        planPoints.push({ x: coords.planX, y: coords.planY, id: holeID });
        actualPoints.push({ x: coords.actualX, y: coords.actualY, id: holeID });
    });
    
    const allX = [...planPoints.map(p => p.x), ...actualPoints.map(p => p.x)];
    const allY = [...planPoints.map(p => p.y), ...actualPoints.map(p => p.y)];
    
    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;
    
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(x, y, width, height);
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`${patternName} Plot`, x + width / 2, y - 10, { align: 'center' });
    
    const legendY = y - 5;
    const legendStartX = x + width / 2 - 30;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    doc.setDrawColor(0, 0, 255);
    doc.setFillColor(255, 255, 255);
    doc.circle(legendStartX, legendY, 1.5, 'D');
    doc.setTextColor(0);
    doc.text('Plan', legendStartX + 5, legendY + 1);
    
    doc.setDrawColor(255, 0, 0);
    doc.setFillColor(255, 0, 0);
    doc.circle(legendStartX + 30, legendY, 1.5, 'FD');
    doc.text('Actual', legendStartX + 35, legendY + 1);
    
    doc.setDrawColor(100);
    doc.setLineWidth(0.3);
    
    doc.line(x, y + height, x + width, y + height);
    doc.line(x, y, x, y + height);
    
    doc.setDrawColor(200);
    doc.setLineWidth(0.1);
    const gridLines = 10;
    
    for (let i = 1; i < gridLines; i++) {
        const gridX = x + (width / gridLines) * i;
        const gridY = y + (height / gridLines) * i;
        
        doc.line(gridX, y, gridX, y + height);
        doc.line(x, gridY, x + width, gridY);
    }
    
    function toCanvasX(dataX) {
        return x + ((dataX - minX) / rangeX) * width;
    }
    
    function toCanvasY(dataY) {
        return y + height - ((dataY - minY) / rangeY) * height;
    }
    
    doc.setDrawColor(0, 0, 255);
    doc.setFillColor(255, 255, 255);
    planPoints.forEach(point => {
        const canvasX = toCanvasX(point.x);
        const canvasY = toCanvasY(point.y);
        doc.circle(canvasX, canvasY, 1.5, 'D');
    });
    
    doc.setDrawColor(255, 0, 0);
    doc.setFillColor(255, 0, 0);
    actualPoints.forEach(point => {
        const canvasX = toCanvasX(point.x);
        const canvasY = toCanvasY(point.y);
        doc.circle(canvasX, canvasY, 1.5, 'FD');
    });
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    
    doc.text('Y Coordinate', x - 10, y + height / 2, { angle: 90, align: 'center' });
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    
    doc.text(minX.toFixed(1), x, y + height + 5, { align: 'left' });
    doc.text(maxX.toFixed(1), x + width, y + height + 5, { align: 'right' });
    
    doc.text(minY.toFixed(1), x - 3, y + height, { align: 'right' });
    doc.text(maxY.toFixed(1), x - 3, y, { align: 'right' });
}

function addFooter(doc) {
    const pageCount = doc.internal.getNumberOfPages();
    
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0);
        
        doc.text(String(i), 15, pageHeight - 10);
        
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const dateString = `${day}-${month}-${year}`;
        
        doc.text(dateString, pageWidth - 15, pageHeight - 10, { align: 'right' });
    }
}

function drawDonutChart(doc, x, y, radius, percentage, title) {
    const centerX = x;
    const centerY = y;
    
    const fillColor = percentage >= 80 ? [0, 128, 0] : [255, 0, 0];
    
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(200, 200, 200);
    doc.circle(centerX, centerY, radius, 'F');
    
    if (percentage > 0) {
        const fullCircle = 2 * Math.PI;
        const arcAngle = (percentage / 100) * fullCircle;
        
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + arcAngle;
        
        doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
        
        if (percentage >= 100) {
            doc.circle(centerX, centerY, radius, 'F');
        } else {
            doc.saveGraphicsState();
            
            doc.moveTo(centerX, centerY);
            doc.lineTo(centerX, centerY - radius);
            
            const arcSegments = 36;
            const angleStep = arcAngle / arcSegments;
            for (let i = 1; i <= arcSegments; i++) {
                const angle = startAngle + (i * angleStep);
                if (angle > endAngle) break;
                
                const x = centerX + radius * Math.cos(angle);
                const y = centerY + radius * Math.sin(angle);
                doc.lineTo(x, y);
            }
            
            doc.lineTo(centerX, centerY);
            
            doc.fill();
            doc.restoreGraphicsState();
        }
    }
    
    doc.setFillColor(255, 255, 255);
    doc.circle(centerX, centerY, radius * 0.6, 'F');
    
    const percentText = `${percentage.toFixed(1)}%`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(fillColor[0], fillColor[1], fillColor[2]);
    doc.text(percentText, centerX, centerY + 4, { align: 'center' });
    
    doc.setTextColor(0);
}

function drawCollarBoxPlot(doc, x, y, width, height, title) {
    const offsets = [];
    Object.values(collarData).forEach(hole => {
        if (hole.offset !== undefined && !isNaN(hole.offset)) {
            offsets.push(hole.offset);
        }
    });
    
    if (offsets.length === 0) return;
    
    offsets.sort((a, b) => a - b);
    
    const chartX = x;
    const chartY = y;
    const chartWidth = width;
    const chartHeight = height;
    
    doc.setDrawColor(0);
    doc.rect(chartX, chartY, chartWidth, chartHeight);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + chartWidth / 2, chartY - 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    
    const min = offsets[0];
    const max = offsets[offsets.length - 1];
    const maxValue = Math.max(collarTolerance * 2, max * 1.1);
    const scale = chartHeight / maxValue;
    
    const q1Index = Math.floor(offsets.length * 0.25);
    const q2Index = Math.floor(offsets.length * 0.5);
    const q3Index = Math.floor(offsets.length * 0.75);
    
    const q1 = offsets[q1Index];
    const q2 = offsets[q2Index];
    const q3 = offsets[q3Index];
    
    const q1Y = chartY + chartHeight - (q1 * scale);
    const q2Y = chartY + chartHeight - (q2 * scale);
    const q3Y = chartY + chartHeight - (q3 * scale);
    const minY = chartY + chartHeight - (min * scale);
    const maxY = chartY + chartHeight - (max * scale);
    
    const boxWidth = chartWidth * 0.3;
    const centerX = chartX + chartWidth / 2;
    
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(centerX - boxWidth/2, q3Y, boxWidth, q1Y - q3Y, 'FD');
    
    doc.setLineWidth(1);
    doc.line(centerX - boxWidth/2, q2Y, centerX + boxWidth/2, q2Y);
    
    doc.setLineWidth(0.3);
    doc.line(centerX, q1Y, centerX, minY);
    doc.line(centerX, q3Y, centerX, maxY);
    
    doc.line(centerX - boxWidth/4, minY, centerX + boxWidth/4, minY);
    doc.line(centerX - boxWidth/4, maxY, centerX + boxWidth/4, maxY);
    
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(0.8);
    const toleranceY = chartY + chartHeight - (collarTolerance * scale);
    doc.line(chartX, toleranceY, chartX + chartWidth, toleranceY);
    
    doc.setFontSize(8);
    doc.setTextColor(0);
    doc.text(`Min: ${min.toFixed(2)}`, chartX + chartWidth + 2, minY);
    doc.text(`Q1: ${q1.toFixed(2)}`, chartX + chartWidth + 2, q1Y);
    doc.text(`Med: ${q2.toFixed(2)}`, chartX + chartWidth + 2, q2Y);
    doc.text(`Q3: ${q3.toFixed(2)}`, chartX + chartWidth + 2, q3Y);
    doc.text(`Max: ${max.toFixed(2)}`, chartX + chartWidth + 2, maxY);
    
    doc.setTextColor(255, 0, 0);
    doc.text(`Tol: ${collarTolerance.toFixed(2)}`, chartX + chartWidth + 2, toleranceY);
    
    doc.setTextColor(0);
}

function drawBarChart(doc, x, y, width, height, data, labels, tolerance, title) {
    const chartX = x;
    const chartY = y;
    const chartWidth = width;
    const chartHeight = height;
    
    doc.setDrawColor(0);
    doc.rect(chartX, chartY, chartWidth, chartHeight);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + chartWidth / 2, chartY - 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    
    const maxValue = Math.max(tolerance * 1.5, ...data.map(val => Math.abs(val)));
    
    const zeroY = chartY + chartHeight / 2;
    doc.setDrawColor(0);
    doc.setLineWidth(0.2);
    doc.line(chartX, zeroY, chartX + chartWidth, zeroY);
    
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(0.3);
    
    const posToleranceY = zeroY - (tolerance / maxValue) * (chartHeight / 2);
    doc.line(chartX, posToleranceY, chartX + chartWidth, posToleranceY);
    
    const negToleranceY = zeroY + (tolerance / maxValue) * (chartHeight / 2);
    doc.line(chartX, negToleranceY, chartX + chartWidth, negToleranceY);
    
    doc.setDrawColor(0);
    
    const maxBars = 20;
    const numBars = Math.min(data.length, maxBars);
    const barWidth = chartWidth / (numBars * 1.5);
    
    for (let i = 0; i < numBars; i++) {
        const barX = chartX + (i * chartWidth / numBars) + (chartWidth / numBars - barWidth) / 2;
        const value = data[i];
        
        let barHeight, barY;
        if (value >= 0) {
            barHeight = (value / maxValue) * (chartHeight / 2);
            barY = zeroY - barHeight;
        } else {
            barHeight = (Math.abs(value) / maxValue) * (chartHeight / 2);
            barY = zeroY;
        }
        
        if (Math.abs(value) <= tolerance) {
            doc.setFillColor(0, 128, 0);
        } else {
            doc.setFillColor(255, 0, 0);
        }
        
        doc.rect(barX, barY, barWidth, barHeight, 'F');
        
        doc.setFontSize(8);
        doc.setTextColor(0);
        doc.text(value.toFixed(1), barX + barWidth/2, value >= 0 ? barY - 1 : barY + barHeight + 3, { align: 'center' });
    }
    
    doc.setFontSize(9);
    doc.text(`+${tolerance.toFixed(1)}`, chartX + chartWidth + 2, posToleranceY);
    doc.text(`-${tolerance.toFixed(1)}`, chartX + chartWidth + 2, negToleranceY);
    
    doc.setTextColor(0);
}

// PDF Generation Functions

function drawCollarPlotOnPDF(doc, x, y, width, height, patternName) {
    if (Object.keys(collarData).length === 0) {
        return;
    }
    
    const planPoints = [];
    const actualPoints = [];
    
    Object.entries(collarData).forEach(([holeID, coords]) => {
        planPoints.push({ x: coords.planX, y: coords.planY, id: holeID });
        actualPoints.push({ x: coords.actualX, y: coords.actualY, id: holeID });
    });
    
    const allX = [...planPoints.map(p => p.x), ...actualPoints.map(p => p.x)];
    const allY = [...planPoints.map(p => p.y), ...actualPoints.map(p => p.y)];
    
    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;
    
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(x, y, width, height);
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`${patternName} Plot`, x + width / 2, y - 10, { align: 'center' });
    
    const legendY = y - 5;
    const legendStartX = x + width / 2 - 30;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    doc.setDrawColor(0, 0, 255);
    doc.setFillColor(255, 255, 255);
    doc.circle(legendStartX, legendY, 1.5, 'D');
    doc.setTextColor(0);
    doc.text('Plan', legendStartX + 5, legendY + 1);
    
    doc.setDrawColor(255, 0, 0);
    doc.setFillColor(255, 0, 0);
    doc.circle(legendStartX + 30, legendY, 1.5, 'FD');
    doc.text('Actual', legendStartX + 35, legendY + 1);
    
    doc.setDrawColor(100);
    doc.setLineWidth(0.3);
    
    doc.line(x, y + height, x + width, y + height);
    doc.line(x, y, x, y + height);
    
    doc.setDrawColor(200);
    doc.setLineWidth(0.1);
    const gridLines = 10;
    
    for (let i = 1; i < gridLines; i++) {
        const gridX = x + (width / gridLines) * i;
        const gridY = y + (height / gridLines) * i;
        
        doc.line(gridX, y, gridX, y + height);
        doc.line(x, gridY, x + width, gridY);
    }
    
    function toCanvasX(dataX) {
        return x + ((dataX - minX) / rangeX) * width;
    }
    
    function toCanvasY(dataY) {
        return y + height - ((dataY - minY) / rangeY) * height;
    }
    
    doc.setDrawColor(0, 0, 255);
    doc.setFillColor(255, 255, 255);
    planPoints.forEach(point => {
        const canvasX = toCanvasX(point.x);
        const canvasY = toCanvasY(point.y);
        doc.circle(canvasX, canvasY, 1.5, 'D');
    });
    
    doc.setDrawColor(255, 0, 0);
    doc.setFillColor(255, 0, 0);
    actualPoints.forEach(point => {
        const canvasX = toCanvasX(point.x);
        const canvasY = toCanvasY(point.y);
        doc.circle(canvasX, canvasY, 1.5, 'FD');
    });
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    
    doc.text('Y Coordinate', x - 10, y + height / 2, { angle: 90, align: 'center' });
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    
    doc.text(minX.toFixed(1), x, y + height + 5, { align: 'left' });
    doc.text(maxX.toFixed(1), x + width, y + height + 5, { align: 'right' });
    
    doc.text(minY.toFixed(1), x - 3, y + height, { align: 'right' });
    doc.text(maxY.toFixed(1), x - 3, y, { align: 'right' });
}

function addFooter(doc) {
    const pageCount = doc.internal.getNumberOfPages();
    
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0);
        
        doc.text(String(i), 15, pageHeight - 10);
        
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const dateString = `${day}-${month}-${year}`;
        
        doc.text(dateString, pageWidth - 15, pageHeight - 10, { align: 'right' });
    }
}

function drawDonutChart(doc, x, y, radius, percentage, title) {
    const centerX = x;
    const centerY = y;
    
    const fillColor = percentage >= 80 ? [0, 128, 0] : [255, 0, 0];
    
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(200, 200, 200);
    doc.circle(centerX, centerY, radius, 'F');
    
    if (percentage > 0) {
        const fullCircle = 2 * Math.PI;
        const arcAngle = (percentage / 100) * fullCircle;
        
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + arcAngle;
        
        doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
        
        if (percentage >= 100) {
            doc.circle(centerX, centerY, radius, 'F');
        } else {
            doc.saveGraphicsState();
            
            doc.moveTo(centerX, centerY);
            doc.lineTo(centerX, centerY - radius);
            
            const arcSegments = 36;
            const angleStep = arcAngle / arcSegments;
            for (let i = 1; i <= arcSegments; i++) {
                const angle = startAngle + (i * angleStep);
                if (angle > endAngle) break;
                
                const x = centerX + radius * Math.cos(angle);
                const y = centerY + radius * Math.sin(angle);
                doc.lineTo(x, y);
            }
            
            doc.lineTo(centerX, centerY);
            
            doc.fill();
            doc.restoreGraphicsState();
        }
    }
    
    doc.setFillColor(255, 255, 255);
    doc.circle(centerX, centerY, radius * 0.6, 'F');
    
    const percentText = `${percentage.toFixed(1)}%`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(fillColor[0], fillColor[1], fillColor[2]);
    doc.text(percentText, centerX, centerY + 4, { align: 'center' });
    
    doc.setTextColor(0);
}

function drawCollarBoxPlot(doc, x, y, width, height, title) {
    const offsets = [];
    Object.values(collarData).forEach(hole => {
        if (hole.offset !== undefined && !isNaN(hole.offset)) {
            offsets.push(hole.offset);
        }
    });
    
    if (offsets.length === 0) return;
    
    offsets.sort((a, b) => a - b);
    
    const chartX = x;
    const chartY = y;
    const chartWidth = width;
    const chartHeight = height;
    
    doc.setDrawColor(0);
    doc.rect(chartX, chartY, chartWidth, chartHeight);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + chartWidth / 2, chartY - 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    
    const min = offsets[0];
    const max = offsets[offsets.length - 1];
    const maxValue = Math.max(collarTolerance * 2, max * 1.1);
    const scale = chartHeight / maxValue;
    
    const q1Index = Math.floor(offsets.length * 0.25);
    const q2Index = Math.floor(offsets.length * 0.5);
    const q3Index = Math.floor(offsets.length * 0.75);
    
    const q1 = offsets[q1Index];
    const q2 = offsets[q2Index];
    const q3 = offsets[q3Index];
    
    const q1Y = chartY + chartHeight - (q1 * scale);
    const q2Y = chartY + chartHeight - (q2 * scale);
    const q3Y = chartY + chartHeight - (q3 * scale);
    const minY = chartY + chartHeight - (min * scale);
    const maxY = chartY + chartHeight - (max * scale);
    
    const boxWidth = chartWidth * 0.3;
    const centerX = chartX + chartWidth / 2;
    
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(centerX - boxWidth/2, q3Y, boxWidth, q1Y - q3Y, 'FD');
    
    doc.setLineWidth(1);
    doc.line(centerX - boxWidth/2, q2Y, centerX + boxWidth/2, q2Y);
    
    doc.setLineWidth(0.3);
    doc.line(centerX, q1Y, centerX, minY);
    doc.line(centerX, q3Y, centerX, maxY);
    
    doc.line(centerX - boxWidth/4, minY, centerX + boxWidth/4, minY);
    doc.line(centerX - boxWidth/4, maxY, centerX + boxWidth/4, maxY);
    
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(0.8);
    const toleranceY = chartY + chartHeight - (collarTolerance * scale);
    doc.line(chartX, toleranceY, chartX + chartWidth, toleranceY);
    
    doc.setFontSize(8);
    doc.setTextColor(0);
    doc.text(`Min: ${min.toFixed(2)}`, chartX + chartWidth + 2, minY);
    doc.text(`Q1: ${q1.toFixed(2)}`, chartX + chartWidth + 2, q1Y);
    doc.text(`Med: ${q2.toFixed(2)}`, chartX + chartWidth + 2, q2Y);
    doc.text(`Q3: ${q3.toFixed(2)}`, chartX + chartWidth + 2, q3Y);
    doc.text(`Max: ${max.toFixed(2)}`, chartX + chartWidth + 2, maxY);
    
    doc.setTextColor(255, 0, 0);
    doc.text(`Tol: ${collarTolerance.toFixed(2)}`, chartX + chartWidth + 2, toleranceY);
    
    doc.setTextColor(0);
}

function drawBarChart(doc, x, y, width, height, data, labels, tolerance, title) {
    const chartX = x;
    const chartY = y;
    const chartWidth = width;
    const chartHeight = height;
    
    doc.setDrawColor(0);
    doc.rect(chartX, chartY, chartWidth, chartHeight);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, chartX + chartWidth / 2, chartY - 2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    
    const maxValue = Math.max(tolerance * 1.5, ...data.map(val => Math.abs(val)));
    
    const zeroY = chartY + chartHeight / 2;
    doc.setDrawColor(0);
    doc.setLineWidth(0.2);
    doc.line(chartX, zeroY, chartX + chartWidth, zeroY);
    
    doc.setDrawColor(255, 0, 0);
    doc.setLineWidth(0.3);
    
    const posToleranceY = zeroY - (tolerance / maxValue) * (chartHeight / 2);
    doc.line(chartX, posToleranceY, chartX + chartWidth, posToleranceY);
    
    const negToleranceY = zeroY + (tolerance / maxValue) * (chartHeight / 2);
    doc.line(chartX, negToleranceY, chartX + chartWidth, negToleranceY);
    
    doc.setDrawColor(0);
    
    const maxBars = 20;
    const numBars = Math.min(data.length, maxBars);
    const barWidth = chartWidth / (numBars * 1.5);
    
    for (let i = 0; i < numBars; i++) {
        const barX = chartX + (i * chartWidth / numBars) + (chartWidth / numBars - barWidth) / 2;
        const value = data[i];
        
        let barHeight, barY;
        if (value >= 0) {
            barHeight = (value / maxValue) * (chartHeight / 2);
            barY = zeroY - barHeight;
        } else {
            barHeight = (Math.abs(value) / maxValue) * (chartHeight / 2);
            barY = zeroY;
        }
        
        if (Math.abs(value) <= tolerance) {
            doc.setFillColor(0, 128, 0);
        } else {
            doc.setFillColor(255, 0, 0);
        }
        
        doc.rect(barX, barY, barWidth, barHeight, 'F');
        
        doc.setFontSize(8);
        doc.setTextColor(0);
        doc.text(value.toFixed(1), barX + barWidth/2, value >= 0 ? barY - 1 : barY + barHeight + 3, { align: 'center' });
    }
    
    doc.setFontSize(9);
    doc.text(`+${tolerance.toFixed(1)}`, chartX + chartWidth + 2, posToleranceY);
    doc.text(`-${tolerance.toFixed(1)}`, chartX + chartWidth + 2, negToleranceY);
    
    doc.setTextColor(0);
}

function addRawDataTable(doc, data, startX, startY) {
    const rowHeight = 10;
    const colWidth = 20;
    const tableX = 15;
    const bottomMargin = 20;
    const pageHeight = doc.internal.pageSize.height;
    
    const columns = [
        ['ID', 'id'],
        ['Burden', 'burden'],
        ['Spacing', 'spacing'],
        ['Init. Stem', 'initialStemming'],
        ['Final Stem', 'finalStemming'],
        ['Length', 'length'],
        ['Charge (kg)', 'charge'],
        ['Plan L.', 'planLength'],
        ['Target D.', 'targetDepth']
    ];
    const tableWidth = colWidth * columns.length;
    
    const formatValue = (val) => {
        if (val === undefined || val === null || val === '' || val === '-') return '-';
        return typeof val === 'number' ? val.toFixed(1) : val.toString();
    };
    
    // Title and header row; returns where the first data row starts
    const drawHeader = (y, title) => {
        doc.setTextColor(0);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(title, 105, y, { align: 'center' });
        
        const headerY = y + 10;
        doc.setDrawColor(0);
        doc.setLineWidth(1.0);
        doc.setFillColor(0);
        doc.rect(tableX, headerY, tableWidth, rowHeight, 'FD');
        
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        columns.forEach(([header], i) => {
            doc.text(header, tableX + (i + 0.5) * colWidth, headerY + (rowHeight / 2) + 1.5, { align: 'center' });
        });
        
        doc.setTextColor(0);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setLineWidth(0.4);
        return headerY + rowHeight;
    };
    
    let rowY = drawHeader(startY, 'Raw Data Table');
    
    data.forEach(row => {
        if (rowY + rowHeight > pageHeight - bottomMargin) {
            doc.addPage();
            rowY = drawHeader(20, 'Raw Data Table (continued)');
        }
        columns.forEach(([, key], i) => {
            doc.rect(tableX + i * colWidth, rowY, colWidth, rowHeight);
            doc.text(formatValue(key === 'id' ? String(row.id) : row[key]), tableX + (i + 0.5) * colWidth, rowY + (rowHeight / 2) + 1.5, { align: 'center' });
        });
        rowY += rowHeight;
    });
}

function drawFallbackIcon(doc, x, y, width, height, iconType) {
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const radius = Math.min(width, height) / 3;
    
    doc.setDrawColor(100);
    doc.setLineWidth(1);
    
    switch(iconType) {
        case 'gpsQuality':
            doc.circle(centerX, centerY - radius/2, radius, 'S');
            doc.setFillColor(100);
            doc.circle(centerX, centerY - radius/2, radius/2, 'F');
            break;
            
        case 'shift':
            doc.circle(centerX, centerY, radius, 'S');
            doc.setFillColor(100);
            doc.circle(centerX + radius/3, centerY - radius/3, radius/2, 'F');
            break;
            
        case 'drill':
            doc.setFillColor(100);
            doc.triangle(centerX, centerY - radius, 
                        centerX - radius, centerY + radius,
                        centerX + radius, centerY + radius, 'FD');
            break;
            
        case 'operator':
            doc.circle(centerX, centerY - radius, radius/2, 'S');
            doc.line(centerX, centerY - radius/2, centerX, centerY + radius);
            doc.line(centerX - radius, centerY, centerX + radius, centerY);
            break;
    }
}

async function addSummaryTableWithImage(doc, x, y, headers, data, imageName, imageWidth, imageHeight) {
    const tableStartX = x + imageWidth + 5;
    const rowHeight = 10;
    const colWidths = headers.map(() => Math.floor((190 - imageWidth - 5) / headers.length));
    
    const iconTypeMap = {
        'GPS_QUALITY.png': 'gpsQuality',
        'SHIFT.png': 'shift',
        'DRILL.png': 'drill',
        'OPERATOR.png': 'operator'
    };
    
    const iconType = iconTypeMap[imageName];
    
    let imageAdded = false;
    try {
        console.log(`Attempting to add image: ${imageName}`);
        const imageData = await loadImageAsBase64(imageName);
        if (imageData) {
            console.log(`Successfully loaded ${imageName}, adding to PDF at position (${x}, ${y})`);
            doc.addImage(imageData, 'PNG', x, y, imageWidth, imageHeight);
            console.log(`Image ${imageName} added successfully`);
            imageAdded = true;
        } else {
            console.log(`No image data returned for: ${imageName}, drawing fallback icon`);
        }
    } catch (e) {
        console.log('Error adding image to PDF:', imageName, e);
    }
    
    if (!imageAdded && iconType) {
        console.log(`Drawing fallback icon for: ${iconType}`);
        drawFallbackIcon(doc, x, y, imageWidth, imageHeight, iconType);
    }
    
    // Header row with thick border (1.0)
    doc.setLineWidth(1.0);
    doc.setFillColor(0);
    const totalWidth = colWidths.reduce((a, b) => a + b, 0);
    doc.rect(tableStartX, y, totalWidth, rowHeight, 'F');
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    let currentX = tableStartX;
    headers.forEach((header, i) => {
        doc.text(header, currentX + (colWidths[i] / 2), y + (rowHeight / 2) + 3, { align: 'center' });
        currentX += colWidths[i];
    });
    
    doc.setTextColor(0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    
    // Data rows with thinner borders (0.4)
    data.forEach((row, i) => {
        const rowY = y + rowHeight + (i * rowHeight);
        
        currentX = tableStartX;
        Object.values(row).forEach((value, j) => {
            if (headers[j].includes('Compliance')) {
                if (value >= 80) {
                    doc.setFillColor(0, 128, 0);
                    doc.rect(currentX, rowY, colWidths[j], rowHeight, 'F');
                    doc.setTextColor(255, 255, 255);
                    doc.setFont('helvetica', 'bold');
                } else {
                    doc.setFillColor(255, 0, 0);
                    doc.rect(currentX, rowY, colWidths[j], rowHeight, 'F');
                    doc.setTextColor(255, 255, 255);
                    doc.setFont('helvetica', 'bold');
                }
            }
            
            const displayValue = typeof value === 'number' ? 
                (headers[j].includes('%') || headers[j].includes('Compliance') ? `${value.toFixed(1)}%` : value.toFixed(0)) : 
                String(value);
            
            doc.text(displayValue, currentX + (colWidths[j] / 2), rowY + (rowHeight / 2) + 3, { align: 'center' });
            
            doc.setTextColor(0);
            doc.setFont('helvetica', 'normal');
            
            currentX += colWidths[j];
        });
        
        // Outer border with thinner line (0.4)
        doc.setDrawColor(0);
        doc.setLineWidth(0.4);
        doc.rect(tableStartX, rowY, totalWidth, rowHeight);
        
        // Vertical dividers
        currentX = tableStartX;
        for (let j = 1; j < headers.length; j++) {
            currentX += colWidths[j - 1];
            doc.line(currentX, rowY, currentX, rowY + rowHeight);
        }
    });
}

function addDrillVarianceTable(doc, x, y, title, data, maxRows = 15) {
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 105, y, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    
    const rowHeight = 9;
    const colWidths = [20, 25, 20, 20, 20, 20, 20, 27, 27];
    const tableX = 10;
    const tableY = y + 8;
    
    const headers = ['Drill', 'Operator', 'Hole ID', 'Target D.', 'Planned D.', 'Sensor D.', 'Dipped D.', 'Var: Tgt vs Sen', 'Var: Tgt vs Dip'];
    
    // Header row with thick border (1.0)
    doc.setDrawColor(0);
    doc.setLineWidth(1.0);
    doc.setFillColor(0);
    const totalWidth = colWidths.reduce((a, b) => a + b, 0);
    doc.rect(tableX, tableY, totalWidth, rowHeight, 'F');
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    let currentX = tableX;
    headers.forEach((header, i) => {
        doc.text(header, currentX + (colWidths[i] / 2), tableY + (rowHeight / 2) + 2.5, { align: 'center' });
        currentX += colWidths[i];
    });
    
    doc.setTextColor(0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    
    const displayRows = Math.min(data.length, maxRows);
    
    // Data rows with thinner borders (0.4)
    for (let i = 0; i < displayRows; i++) {
        const row = data[i];
        const rowY = tableY + rowHeight + (i * rowHeight);
        
        currentX = tableX;
        const values = [
            row.drill,
            row.operator,
            row.holeID,
            row.targetDepth,
            row.plannedDepth,
            row.sensorDepth,
            row.dippedDepth,
            row.varianceTargetSensor,
            row.varianceTargetDipped
        ];
        
        values.forEach((value, j) => {
            const isVarianceCol = j >= 7;
            const numValue = typeof value === 'number' ? value : null;
            
            if (isVarianceCol && numValue !== null && Math.abs(numValue) > 0.5) {
                doc.setTextColor(255, 0, 0);
                doc.setFont('helvetica', 'bold');
            } else {
                doc.setTextColor(0);
                doc.setFont('helvetica', 'normal');
            }
            
            const displayValue = typeof value === 'number' ? value.toFixed(1) : (value === null || value === '-' ? '-' : String(value));
            
            doc.text(displayValue, currentX + (colWidths[j] / 2), rowY + (rowHeight / 2) + 2.5, { align: 'center' });
            
            currentX += colWidths[j];
        });
        
        doc.setDrawColor(0);
        doc.setLineWidth(0.4);
        doc.rect(tableX, rowY, totalWidth, rowHeight);
        
        currentX = tableX;
        for (let j = 1; j < headers.length; j++) {
            currentX += colWidths[j - 1];
            doc.line(currentX, rowY, currentX, rowY + rowHeight);
        }
    }
    
    if (data.length > maxRows) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(0);
        doc.text(`* Showing ${maxRows} of ${data.length} rows`, tableX, tableY + rowHeight * (displayRows + 1) + 5);
    }
    
    return tableY + rowHeight * (displayRows + 1) + 10;
}

function addCommentsToPDF(doc) {
    if (!userComments || userComments.trim() === '') {
        return;
    }
    
    doc.addPage();
    
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Comments & Notes', 105, 20, { align: 'center' });
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = userComments;
    
    let yPosition = 35;
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    const maxWidth = pageWidth - (margin * 2);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(15);
    doc.setTextColor(0);
    
    const processNode = (node) => {
        if (yPosition > pageHeight - 30) {
            doc.addPage();
            yPosition = 20;
        }
        
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent.trim();
            if (text) {
                const lines = doc.splitTextToSize(text, maxWidth);
                lines.forEach(line => {
                    if (yPosition > pageHeight - 30) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    doc.text(line, margin, yPosition);
                    yPosition += 7;
                });
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const tagName = node.tagName.toLowerCase();
            
            if (tagName === 'br') {
                yPosition += 7;
            } else if (tagName === 'p' || tagName === 'div') {
                yPosition += 3;
                Array.from(node.childNodes).forEach(processNode);
                yPosition += 3;
            } else if (tagName === 'strong' || tagName === 'b') {
                doc.setFont('helvetica', 'bold');
                Array.from(node.childNodes).forEach(processNode);
                doc.setFont('helvetica', 'normal');
            } else if (tagName === 'em' || tagName === 'i') {
                doc.setFont('helvetica', 'italic');
                Array.from(node.childNodes).forEach(processNode);
                doc.setFont('helvetica', 'normal');
            } else if (tagName === 'u') {
                Array.from(node.childNodes).forEach(processNode);
            } else if (tagName === 'ul') {
                Array.from(node.childNodes).forEach(child => {
                    if (child.tagName && child.tagName.toLowerCase() === 'li') {
                        if (yPosition > pageHeight - 30) {
                            doc.addPage();
                            yPosition = 20;
                        }
                        doc.text('• ', margin + 5, yPosition);
                        const text = child.textContent.trim();
                        const lines = doc.splitTextToSize(text, maxWidth - 10);
                        lines.forEach((line, index) => {
                            if (yPosition > pageHeight - 30) {
                                doc.addPage();
                                yPosition = 20;
                            }
                            doc.text(line, margin + 10, yPosition);
                            yPosition += 7;
                        });
                    }
                });
            } else if (tagName === 'ol') {
                let counter = 1;
                Array.from(node.childNodes).forEach(child => {
                    if (child.tagName && child.tagName.toLowerCase() === 'li') {
                        if (yPosition > pageHeight - 30) {
                            doc.addPage();
                            yPosition = 20;
                        }
                        doc.text(`${counter}. `, margin + 5, yPosition);
                        const text = child.textContent.trim();
                        const lines = doc.splitTextToSize(text, maxWidth - 10);
                        lines.forEach((line, index) => {
                            if (yPosition > pageHeight - 30) {
                                doc.addPage();
                                yPosition = 20;
                            }
                            doc.text(line, margin + 12, yPosition);
                            yPosition += 7;
                        });
                        counter++;
                    }
                });
            } else if (tagName === 'span' || tagName === 'font') {
                const color = node.style.color;
                if (color) {
                    const rgb = color.match(/\d+/g);
                    if (rgb && rgb.length >= 3) {
                        doc.setTextColor(parseInt(rgb[0]), parseInt(rgb[1]), parseInt(rgb[2]));
                    }
                }
                
                const fontSize = node.style.fontSize;
                if (fontSize) {
                    const size = parseInt(fontSize);
                    if (!isNaN(size)) {
                        doc.setFontSize(size);
                    }
                }
                
                const fontFamily = node.style.fontFamily;
                if (fontFamily) {
                    if (fontFamily.includes('Times') || fontFamily.includes('serif')) {
                        doc.setFont('times', 'normal');
                    } else if (fontFamily.includes('Courier')) {
                        doc.setFont('courier', 'normal');
                    } else {
                        doc.setFont('helvetica', 'normal');
                    }
                }
                
                Array.from(node.childNodes).forEach(processNode);
                
                doc.setTextColor(0);
                doc.setFontSize(12);
                doc.setFont('helvetica', 'normal');
            } else {
                Array.from(node.childNodes).forEach(processNode);
            }
        }
    };
    
    Array.from(tempDiv.childNodes).forEach(processNode);
}

async function downloadPDF() {
    try {
        const { jsPDF } = window.jspdf;
        
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const insightsElement = document.getElementById("insightsContent");
        if (!insightsElement || insightsElement.innerText.trim() === "") {
            alert("Please generate insights first by clicking the lightbulb icon.");
            return;
        }

        doc.setFontSize(12);
        let startX = 15;
        let startY = 30;
        const textWidth = 85;
        const chartWidth = 85;
        const chartHeight = 50;
        const sectionGap = 15;
        
        const reportTitle = `${importedFileName} Analysis Report`;
        
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(reportTitle, 105, 15, { align: 'center' });
        doc.setFontSize(12);
    
        const plotData = {
            burden: [],
            spacing: [],
            initialStemming: [],
            finalStemming: [],
            lengthTarget: [],
            lengthPlan: []
        };

        const plotLabels = {
            burden: [],
            spacing: [],
            initialStemming: [],
            finalStemming: [],
            lengthTarget: [],
            lengthPlan: []
        };

        Object.values(storedValues).forEach(dataset => {
            Object.values(dataset).forEach(point => {
                if (point.burden !== undefined) {
                    plotData.burden.push(point.burden - burdenValue);
                    plotLabels.burden.push(point.id || '');
                }
                if (point.spacing !== undefined) {
                    plotData.spacing.push(point.spacing - spacingValue);
                    plotLabels.spacing.push(point.id || '');
                }
                if (point.initialStemming !== undefined) {
                    plotData.initialStemming.push(point.initialStemming - initialStemmingValue);
                    plotLabels.initialStemming.push(point.id || '');
                }
                if (point.finalStemming !== undefined) {
                    plotData.finalStemming.push(point.finalStemming - finalStemmingValue);
                    plotLabels.finalStemming.push(point.id || '');
                }
                if (point.length !== undefined && point.id) {
                    const holeIDStr = String(point.id);
                    const targetDepth = targetDepths[holeIDStr];
                    if (targetDepth !== undefined && !isNaN(targetDepth)) {
                        plotData.lengthTarget.push(point.length - targetDepth);
                        plotLabels.lengthTarget.push(point.id || '');
                    }
                }
                if (point.length !== undefined && point.planLength !== undefined && 
                    point.planLength !== null && !isNaN(point.planLength)) {
                    plotData.lengthPlan.push(point.length - point.planLength);
                    plotLabels.lengthPlan.push(point.id || '');
                }
            });
        });

        function addMetricSection(title, data, labels, targetValue, tolerance, metricData) {
            try {
                doc.setFontSize(12);
                doc.setFont('helvetica', 'bold');
                doc.text(title, startX, startY);
                doc.setFont('helvetica', 'normal');
                
                const textStartY = startY + 7;
                
                doc.setFontSize(12);
                const complianceText = `Compliance: ${metricData.compliance.toFixed(1)}%`;
                doc.text(complianceText, startX, textStartY);
                doc.text(`Measurements: ${metricData.total}`, startX, textStartY + 7);
                
                if (title !== "COLLAR COMPLIANCE") {
                    doc.text(`Average: ${metricData.avg.toFixed(1)}`, startX, textStartY + 14);
                    doc.text(`Max: ${metricData.max !== -Infinity ? metricData.max.toFixed(1) : 'N/A'}`, startX, textStartY + 21);
                    doc.text(`Min: ${metricData.min !== Infinity ? metricData.min.toFixed(1) : 'N/A'}`, startX, textStartY + 28);
                }
                
                if (title.includes("LENGTH")) {
                    doc.text(`Overdrill: ${metricData.above}`, startX, textStartY + 35);
                    doc.text(`Underdrill: ${metricData.below}`, startX, textStartY + 42);
                } else if (title === "BURDEN") {
                    doc.text(`Over burden: ${metricData.above}`, startX, textStartY + 35);
                    doc.text(`Under burden: ${metricData.below}`, startX, textStartY + 42);
                } else if (title === "SPACING") {
                    doc.text(`Over spacing: ${metricData.above}`, startX, textStartY + 35);
                    doc.text(`Under spacing: ${metricData.below}`, startX, textStartY + 42);
                } else if (title.endsWith("STEMMING")) {
                    doc.text(`Over stemming: ${metricData.above}`, startX, textStartY + 35);
                    doc.text(`Under stemming: ${metricData.below}`, startX, textStartY + 42);
                } else if (title === "COLLAR COMPLIANCE") {
                    doc.text(`Average Offset: ${metricData.avg.toFixed(2)}`, startX, textStartY + 14);
                    doc.text(`Max Offset: ${metricData.max !== -Infinity ? metricData.max.toFixed(2) : 'N/A'}`, startX, textStartY + 21);
                    doc.text(`> 1 <= 2: ${metricData.between1and2}`, startX, textStartY + 28);
                    doc.text(`> 2: ${metricData.greaterThan2}`, startX, textStartY + 35);
                }

                if (data.length > 0 && title !== "COLLAR COMPLIANCE") {
                    const barChartX = startX + textWidth + 25;
                    
                    drawBarChart(
                        doc, 
                        barChartX, 
                        textStartY - 7,
                        chartWidth - 25,
                        chartHeight, 
                        data, 
                        labels,
                        tolerance,
                        `${title} Deviation`
                    );
                    
                    drawDonutChart(
                        doc,
                        startX + textWidth - 10,
                        textStartY + 18,
                        22,
                        metricData.compliance,
                        title
                    );
                }
                
                if (title === "COLLAR COMPLIANCE") {
                    const boxPlotX = startX + textWidth + 25;
                    
                    drawCollarBoxPlot(
                        doc,
                        boxPlotX,
                        textStartY - 7,
                        chartWidth - 25,
                        chartHeight,
                        'Collar Offset Distribution'
                    );
                    
                    drawDonutChart(
                        doc,
                        startX + textWidth - 10,
                        textStartY + 18,
                        22,
                        metricData.compliance,
                        title
                    );
                }
                
                startY += title === "COLLAR COMPLIANCE" ? 75 : 65;
                doc.setLineWidth(0.8);
                doc.line(startX, startY - 10, startX + textWidth + chartWidth, startY - 10);
                startY += sectionGap;
            } catch (error) {
                console.error("Error in addMetricSection:", error);
            }
        }

        let burdenMetrics = calculateMetrics('burden', burdenValue, burdenTolerance);
        addMetricSection("BURDEN", plotData.burden, plotLabels.burden, burdenValue, burdenTolerance, burdenMetrics);

        let spacingMetrics = calculateMetrics('spacing', spacingValue, spacingTolerance);
        addMetricSection("SPACING", plotData.spacing, plotLabels.spacing, spacingValue, spacingTolerance, spacingMetrics);

        if (startY > 230) {
            doc.addPage();
            startY = 30;
        }

        let initialStemmingMetrics = calculateMetrics('initialStemming', initialStemmingValue, initialStemmingTolerance);
        addMetricSection("INITIAL STEMMING", plotData.initialStemming, plotLabels.initialStemming, initialStemmingValue, initialStemmingTolerance, initialStemmingMetrics);

        if (startY > 230) {
            doc.addPage();
            startY = 30;
        }

        let finalStemmingMetrics = calculateMetrics('finalStemming', finalStemmingValue, finalStemmingTolerance);
        addMetricSection("FINAL STEMMING", plotData.finalStemming, plotLabels.finalStemming, finalStemmingValue, finalStemmingTolerance, finalStemmingMetrics);

        if (startY > 230) {
            doc.addPage();
            startY = 30;
        }

        let lengthTargetMetrics = calculateMetricsForLength();
        addMetricSection("LENGTH (vs Target)", plotData.lengthTarget, plotLabels.lengthTarget, 0, lengthTolerance, lengthTargetMetrics);
        
        if (startY > 230) {
            doc.addPage();
            startY = 30;
        }

        let lengthPlanMetrics = calculateMetricsForPlanLength();
        addMetricSection("LENGTH (vs Plan)", plotData.lengthPlan, plotLabels.lengthPlan, 0, lengthTolerance, lengthPlanMetrics);
        
        const chargeMetrics = calculateMetrics('charge', 0, Infinity);
        if (chargeMetrics.total > 0) {
            if (startY > 230) {
                doc.addPage();
                startY = 30;
            }
            
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('EXPLOSIVE CHARGE (kg)', startX, startY);
            doc.setFont('helvetica', 'normal');
            [
                `Measurements: ${chargeMetrics.total}`,
                `Total: ${chargeMetrics.sum.toFixed(1)}`,
                `Average: ${chargeMetrics.avg.toFixed(1)}`,
                `Max: ${chargeMetrics.max.toFixed(1)}`,
                `Min: ${chargeMetrics.min.toFixed(1)}`
            ].forEach((line, i) => doc.text(line, startX, startY + 7 * (i + 1)));
            
            doc.setDrawColor(0);
            doc.setLineWidth(0.8);
            doc.line(startX, startY + 42, startX + textWidth + chartWidth, startY + 42);
            startY += 42 + sectionGap;
        }
        
        if (Object.keys(collarData).length > 0) {
            if (startY > 230) {
                doc.addPage();
                startY = 30;
            }
            
            const collarMetrics = calculateCollarComplianceMetrics();
            
            const collarOffsets = [];
            Object.values(collarData).forEach(hole => {
                if (hole.offset !== undefined && !isNaN(hole.offset)) {
                    collarOffsets.push(hole.offset);
                }
            });
            
            addMetricSection("COLLAR COMPLIANCE", collarOffsets, [], collarTolerance, collarTolerance, collarMetrics);
        }
        
        startY += 10;
        
        const tableData = [];
        Object.values(storedValues).forEach(dataset => {
            Object.values(dataset).forEach(point => {
                if (hasMeasurements(point)) {
                    
                    const holeIDStr = String(point.id);
                    const targetDepth = targetDepths[holeIDStr];
                    
                    tableData.push({
                        id: point.id || '',
                        burden: point.burden,
                        spacing: point.spacing,
                        initialStemming: point.initialStemming,
                        finalStemming: point.finalStemming,
                        length: point.length,
                        charge: point.charge,
                        planLength: point.planLength,
                        targetDepth: targetDepth !== undefined ? targetDepth : '-'
                    });
                }
            });
        });
        
        if (tableData.length > 0) {
            const remainingSpace = doc.internal.pageSize.height - startY - 30;
            if (remainingSpace < 50) {
                doc.addPage();
                startY = 30;
            }
            addRawDataTable(doc, tableData, startX, startY);
        }

        if (Object.keys(collarData).length > 0) {
            doc.addPage('a4', 'landscape');
            startY = 30;
            
            const pageWidth = doc.internal.pageSize.width;
            const pageHeight = doc.internal.pageSize.height;
            
            const plotWidth = pageWidth - 40;
            const plotHeight = pageHeight - 60;
            const plotX = 20;
            const plotY = 40;
            
            drawCollarPlotOnPDF(doc, plotX, plotY, plotWidth, plotHeight, importedFileName);
            
            doc.addPage('a4', 'portrait');
            startY = 5;
            
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text(importedFileName, 105, startY + 5, { align: 'center' });
            startY += 15;
            
            const gpsStats = getGPSQualityStats();
            if (gpsStats.length > 0) {
                const gpsTableData = gpsStats.map(stat => ({
                    quality: stat.quality,
                    total: stat.count,
                    percentage: stat.percentage
                }));
                
                await addSummaryTableWithImage(doc, 15, startY, ['GPS Quality', 'Total Holes', '%'], 
                    gpsTableData, 'GPS_QUALITY.png', 30, 30);
                
                startY += 10 + (gpsTableData.length * 10) + 10;
            }
            
            const shiftStats = getShiftStats();
            if (shiftStats.length > 0) {
                if (startY > 250) {
                    doc.addPage();
                    startY = 15;
                }
                
                const shiftTableData = shiftStats.map(stat => ({
                    shift: stat.shift,
                    total: stat.total,
                    deviated: stat.deviated,
                    compliance: stat.compliance
                }));
                
                await addSummaryTableWithImage(doc, 15, startY, ['Shift', 'Total Holes', 'Deviated Holes', '% Compliance'], 
                    shiftTableData, 'SHIFT.png', 30, 30);
                
                startY += 10 + (shiftTableData.length * 10) + 10;
            }
            
            const drillStats = getDrillStats();
            if (drillStats.length > 0) {
                if (startY > 250) {
                    doc.addPage();
                    startY = 15;
                }
                
                const drillTableData = drillStats.map(stat => ({
                    drill: stat.drill,
                    total: stat.total,
                    deviated: stat.deviated,
                    compliance: stat.compliance
                }));
                
                await addSummaryTableWithImage(doc, 15, startY, ['Drill', 'Total Holes', 'Deviated Holes', '% Compliance'], 
                    drillTableData, 'DRILL.png', 30, 30);
                
                startY += 10 + (drillTableData.length * 10) + 10;
            }
            
            const operatorStats = getOperatorStats();
            if (operatorStats.length > 0) {
                const operatorsPerPage = 15;
                const pageOperators = operatorStats.slice(0, operatorsPerPage);
                
                const operatorTableData = pageOperators.map(stat => ({
                    operator: stat.operator,
                    drill: stat.drill,
                    total: stat.total,
                    deviated: stat.deviated,
                    compliance: stat.compliance
                }));
                
                try {
                    const imageData = await loadImageAsBase64('OPERATOR.png');
                    if (imageData) {
                        doc.addImage(imageData, 'PNG', 15, startY, 30, 30);
                    }
                } catch (e) {
                    console.log('Could not add OPERATOR image:', e);
                }
                
                const opTableX = 50;
                const opTableY = startY;
                const pageWidth = doc.internal.pageSize.width;
                const availableWidth = pageWidth - opTableX - 10;
                const opColWidths = [
                    availableWidth * 0.25,
                    availableWidth * 0.20,
                    availableWidth * 0.20,
                    availableWidth * 0.20,
                    availableWidth * 0.15
                ];
                const rowHeight = 10;
                
                // Header row with thick border (1.0)
                doc.setLineWidth(1.0);
                doc.setFillColor(0);
                const totalWidth = opColWidths.reduce((a, b) => a + b, 0);
                doc.rect(opTableX, opTableY, totalWidth, rowHeight, 'F');
                
                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(255, 255, 255);
                const opHeaders = ['Operator', 'Drill', 'Total Holes', 'Deviated', '% Compliance'];
                let currentX = opTableX;
                opHeaders.forEach((header, i) => {
                    doc.text(header, currentX + (opColWidths[i] / 2), opTableY + (rowHeight / 2) + 3, { align: 'center' });
                    currentX += opColWidths[i];
                });
                
                doc.setTextColor(0);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                
                // Data rows with thinner borders (0.4)
                operatorTableData.forEach((row, i) => {
                    const rowY = opTableY + rowHeight + (i * rowHeight);
                    
                    currentX = opTableX;
                    [row.operator, row.drill, row.total, row.deviated, row.compliance].forEach((value, j) => {
                        if (j === 4) {
                            if (value >= 80) {
                                doc.setFillColor(0, 128, 0);
                                doc.rect(currentX, rowY, opColWidths[j], rowHeight, 'F');
                                doc.setTextColor(255, 255, 255);
                                doc.setFont('helvetica', 'bold');
                            } else {
                                doc.setFillColor(255, 0, 0);
                                doc.rect(currentX, rowY, opColWidths[j], rowHeight, 'F');
                                doc.setTextColor(255, 255, 255);
                                doc.setFont('helvetica', 'bold');
                            }
                        }
                        
                        const displayValue = j === 4 ? `${value.toFixed(1)}%` : 
                                           (typeof value === 'number' ? value.toFixed(0) : String(value));
                        
                        doc.text(displayValue, currentX + (opColWidths[j] / 2), rowY + (rowHeight / 2) + 3, { align: 'center' });
                        
                        doc.setTextColor(0);
                        doc.setFont('helvetica', 'normal');
                        
                        currentX += opColWidths[j];
                    });
                    
                    doc.setDrawColor(0);
                    doc.setLineWidth(0.4);
                    doc.rect(opTableX, rowY, totalWidth, rowHeight);
                    
                    currentX = opTableX;
                    for (let j = 1; j < opHeaders.length; j++) {
                        currentX += opColWidths[j - 1];
                        doc.line(currentX, rowY, currentX, rowY + rowHeight);
                    }
                });
                
                if (operatorStats.length > operatorsPerPage) {
                    doc.setFontSize(10);
                    doc.setFont('helvetica', 'italic');
                    doc.text(`* Showing ${operatorsPerPage} of ${operatorStats.length} operators`, opTableX, 
                        opTableY + rowHeight * (operatorsPerPage + 1) + 5);
                }
            }
            
            const underdrillData = getUnderdrillData();
            if (underdrillData.length > 0) {
                doc.addPage();
                startY = 20;
                startY = addDrillVarianceTable(doc, 10, startY, 'Underdrill Analysis', underdrillData);
            }
            
            const overdrillData = getOverdrillData();
            if (overdrillData.length > 0) {
                if (startY > 200 || underdrillData.length === 0) {
                    doc.addPage();
                    startY = 20;
                }
                startY = addDrillVarianceTable(doc, 10, startY, 'Overdrill Analysis', overdrillData);
            }
        }

        addCommentsToPDF(doc);

        addPhotosToPDF(doc);

        addFooter(doc);
        
        doc.save(`${reportTitle}.pdf`);
        
    } catch (error) {
        console.error("PDF generation error:", error);
        alert("There was an error generating the PDF. Please check the console for details.");
    }
}

// ---------------------------------------------------------------------------
// Pattern bounds
// ---------------------------------------------------------------------------

function getPatternBounds() {
    const axis = (values) => {
        const numbers = values.map(Number).filter((n, i) => values[i] !== null && values[i] !== undefined && Number.isFinite(n));
        if (numbers.length === 0) return { min: 0, max: 50 };
        const min = Math.min(...numbers);
        const max = Math.max(...numbers);
        const padding = (max - min) * 0.05 || 10;
        return { min: min - padding, max: max + padding };
    };
    return { x: axis(chartData.xValues), y: axis(chartData.yValues) };
}

function applyPatternBounds() {
    const bounds = getPatternBounds();
    Object.assign(myChart.options.scales.x, bounds.x);
    Object.assign(myChart.options.scales.y, bounds.y);
    myChart.update('none');
}

// Files saved before the split hold one "stemming" value per hole. It becomes
// Final Stemming.
function migrateOldStemming(values) {
    Object.values(values).forEach(dataset => {
        Object.values(dataset).forEach(point => {
            if (point.stemming !== undefined) {
                if (point.finalStemming === undefined) point.finalStemming = point.stemming;
                delete point.stemming;
            }
        });
    });
}

function keepInViewport(element) {
    const rect = element.getBoundingClientRect();
    const margin = 8;
    const topLimit = document.querySelector('.top-controls').getBoundingClientRect().bottom + margin;
    const dx = Math.min(0, window.innerWidth - margin - rect.right) || Math.max(0, margin - rect.left);
    let dy = Math.min(0, window.innerHeight - margin - rect.bottom);
    if (rect.top + dy < topLimit) dy = topLimit - rect.top;
    element.style.left = `${parseFloat(element.style.left) + dx}px`;
    element.style.top = `${parseFloat(element.style.top) + dy}px`;
}

// ---------------------------------------------------------------------------
// Table view
// ---------------------------------------------------------------------------

let tableVisible = false;

document.getElementById('tableSearch').addEventListener('input', filterTable);
document.getElementById('dataTableBody').addEventListener('input', handleTableEdit);
document.getElementById('dataTableBody').addEventListener('change', handleTableEdit);
document.getElementById('dataTableBody').addEventListener('keydown', handleTableKeydown);
document.getElementById('dataTableBody').addEventListener('focusin', event => {
    if (event.target.tagName !== 'INPUT') return;
    setActiveInput(event.target);
    if (usesTouch() && !keypadVisible) showKeypad();
    event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});

function usesTouch() {
    return window.matchMedia('(pointer: coarse)').matches;
}

function toggleTableView() {
    if (!tableVisible) {
        cancelHolePlacement();
        updateAllTextBoxValues();
        clearAllTextBoxes();
    }
    hideKeypad();
    closeMapSearch();
    
    tableVisible = !tableVisible;
    document.body.classList.toggle('table-mode', tableVisible);
    document.getElementById('tableViewButton').classList.toggle('active', tableVisible);
    document.getElementById('tableViewButton').title = tableVisible ? 'Map View' : 'Table View';
    document.getElementById('tableView').style.display = tableVisible ? 'flex' : 'none';
    
    if (tableVisible) {
        renderTable();
    } else {
        updateChartColors();
        updateLabelsIfVisible();
    }
}

function renderTable() {
    const head = document.getElementById('dataTableHead');
    const body = document.getElementById('dataTableBody');
    const inputMode = usesTouch() ? 'none' : 'decimal';
    
    head.replaceChildren(...['Hole ID', ...MEASUREMENTS.map(({ label }) => label), 'Plan Length', 'Target Depth'].map(text => {
        const th = document.createElement('th');
        th.textContent = text;
        return th;
    }));
    
    const formatDepth = value => typeof value === 'number' ? value.toFixed(1) : (value || '-');
    const rows = [];
    Object.entries(storedValues[0] || {}).forEach(([index, point]) => {
        if (point.id === undefined || point.id === null || point.id === '') return;
        
        const row = document.createElement('tr');
        row.dataset.index = index;
        row.classList.toggle('has-data', hasMeasurements(point));
        
        const idCell = row.insertCell();
        idCell.textContent = point.id;
        if (point.manual) {
            const tag = document.createElement('span');
            tag.className = 'manual-tag';
            tag.textContent = 'added';
            idCell.appendChild(tag);
        }
        
        MEASUREMENTS.forEach(({ field, label }) => {
            const input = document.createElement('input');
            input.type = 'text';
            input.inputMode = inputMode;
            input.autocomplete = 'off';
            input.dataset.field = field;
            input.value = point[field] ?? '';
            input.setAttribute('aria-label', `${label}, hole ${point.id}`);
            row.insertCell().appendChild(input);
        });
        
        row.insertCell().textContent = formatDepth(point.planLength);
        row.insertCell().textContent = formatDepth(targetDepths[String(point.id)]);
        rows.push(row);
    });
    
    body.replaceChildren(...rows);
    document.getElementById('dataTable').style.display = rows.length ? '' : 'none';
    document.getElementById('tableEmpty').style.display = rows.length ? 'none' : 'block';
    filterTable();
    updateTableCount();
}

function filterTable() {
    const query = document.getElementById('tableSearch').value.trim().toLowerCase();
    document.querySelectorAll('#dataTableBody tr').forEach(row => {
        const id = String(storedValues[0][row.dataset.index].id).toLowerCase();
        row.style.display = id.includes(query) ? '' : 'none';
    });
}

function updateTableCount() {
    const rows = document.querySelectorAll('#dataTableBody tr');
    const filled = document.querySelectorAll('#dataTableBody tr.has-data').length;
    document.getElementById('tableCount').textContent = rows.length ? `${filled} of ${rows.length} holes have data` : '';
}

function handleTableEdit(event) {
    const input = event.target;
    const row = input.closest('tr');
    
    if (input.value.includes(',')) input.value = input.value.replace(',', '.');
    const text = input.value.trim();
    const valid = text === '' || text === '.' || Number.isFinite(Number(text));
    
    input.classList.toggle('invalid', !valid);
    updateStoredValue(0, Number(row.dataset.index), input.dataset.field, valid ? text : '');
    row.classList.toggle('has-data', hasMeasurements(storedValues[0][row.dataset.index]));
    updateTableCount();
}

function handleTableKeydown(event) {
    if (event.key === 'Enter' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveTableFocus(event.target, event.key === 'ArrowUp' ? -1 : 1);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !/[0-9.,]/.test(event.key)) {
        event.preventDefault();
    }
}

function moveTableFocus(input, step) {
    let row = input.closest('tr');
    do {
        row = step > 0 ? row.nextElementSibling : row.previousElementSibling;
    } while (row && row.style.display === 'none');
    if (row) focusTableInput(row.querySelector(`input[data-field="${input.dataset.field}"]`));
}

function focusNextTableCell() {
    const inputs = [...document.querySelectorAll('#dataTableBody input')].filter(input => input.closest('tr').style.display !== 'none');
    const next = inputs[inputs.indexOf(activeInput) + 1];
    if (activeInput && next) {
        focusTableInput(next);
    } else {
        hideKeypad();
    }
}

function focusTableInput(input) {
    input.focus();
    input.select();
}

function fitTableAboveKeypad() {
    const tableView = document.getElementById('tableView');
    const keypad = document.getElementById('customKeypad');
    if (!tableVisible || !keypadVisible) {
        tableView.style.bottom = '';
        return;
    }
    const gapBelow = window.innerHeight - tableView.parentElement.getBoundingClientRect().bottom;
    tableView.style.bottom = `${Math.max(0, keypad.offsetHeight - gapBelow)}px`;
}

window.addEventListener('resize', fitTableAboveKeypad);

// ---------------------------------------------------------------------------
// Manual holes
// ---------------------------------------------------------------------------

// While a hole is being placed: { x, y, index, pin }. index is null for a new hole.
let placement = null;

document.getElementById('placementConfirm').addEventListener('click', confirmHolePlacement);
document.getElementById('placementCancel').addEventListener('click', cancelHolePlacement);
document.getElementById('placementId').addEventListener('keydown', event => {
    if (event.key === 'Enter') confirmHolePlacement();
});

function toggleHolePlacement() {
    if (placement) {
        cancelHolePlacement();
    } else {
        startHolePlacement();
    }
}

function startHolePlacement(index = null) {
    cancelHolePlacement();
    if (tableVisible) toggleTableView();
    hideKeypad();
    updateAllTextBoxValues();
    clearAllTextBoxes();
    
    // Allow a pattern to be started from scratch, with no imported file
    if (!myChart) {
        jsonData = [['ID', 'X', 'Y', 'Z', 'Plan Length']];
        plotData(jsonData);
    }
    
    const existing = index === null ? null : storedValues[0][index];
    const { x: xScale, y: yScale } = myChart.scales;
    
    const pin = document.createElement('div');
    pin.className = 'placement-pin';
    pin.innerHTML = '<svg viewBox="0 0 48 58"><path d="M24 57C24 57 44 34 44 21A20 20 0 0 0 4 21C4 34 24 57 24 57Z" stroke="#fff" stroke-width="2"/><circle cx="24" cy="21" r="7" fill="#fff"/></svg>';
    pin.querySelector('path').style.fill = manualHoleColor;
    pin.addEventListener('pointerdown', startPinDrag);
    document.querySelector('.chart-container').appendChild(pin);
    
    placement = {
        x: existing ? existing.x : (xScale.min + xScale.max) / 2,
        y: existing ? existing.y : (yScale.min + yScale.max) / 2,
        index: index,
        pin: pin
    };
    
    document.getElementById('placementTitle').textContent = existing ? `Move hole ${existing.id}` : 'Add hole';
    document.getElementById('placementConfirmText').textContent = existing ? 'Save' : 'Place Hole';
    document.getElementById('placementId').value = existing ? existing.id : getNextManualId();
    document.getElementById('placementPlanLength').value = existing?.planLength ?? '';
    document.getElementById('placementBar').style.display = 'flex';
    document.getElementById('addHoleButton').classList.add('active');
    positionPlacementPin();
}

function cancelHolePlacement() {
    if (!placement) return;
    placement.pin.remove();
    placement = null;
    document.getElementById('placementBar').style.display = 'none';
    document.getElementById('addHoleButton').classList.remove('active');
}

// Runs after every chart render, so the pin follows panning, zooming and resizing
function positionPlacementPin() {
    if (!placement || !myChart) return;
    placement.pin.style.left = `${myChart.scales.x.getPixelForValue(placement.x)}px`;
    placement.pin.style.top = `${myChart.scales.y.getPixelForValue(placement.y)}px`;
    document.getElementById('placementCoords').textContent = `X ${placement.x.toFixed(2)}  Y ${placement.y.toFixed(2)}`;
}

function startPinDrag(event) {
    event.preventDefault();
    const pin = event.currentTarget;
    // Keep the grab offset so the tip stays visible under a finger
    const offsetX = event.clientX - parseFloat(pin.style.left);
    const offsetY = event.clientY - parseFloat(pin.style.top);
    
    pin.setPointerCapture(event.pointerId);
    pin.classList.add('dragging');
    
    const move = e => {
        const area = myChart.chartArea;
        const px = Math.max(area.left, Math.min(area.right, e.clientX - offsetX));
        const py = Math.max(area.top, Math.min(area.bottom, e.clientY - offsetY));
        placement.x = myChart.scales.x.getValueForPixel(px);
        placement.y = myChart.scales.y.getValueForPixel(py);
        positionPlacementPin();
    };
    const end = () => {
        pin.classList.remove('dragging');
        pin.removeEventListener('pointermove', move);
        pin.removeEventListener('pointerup', end);
        pin.removeEventListener('pointercancel', end);
    };
    pin.addEventListener('pointermove', move);
    pin.addEventListener('pointerup', end);
    pin.addEventListener('pointercancel', end);
}

function isHoleIdTaken(id, exceptIndex = null) {
    return Object.entries(storedValues[0] || {}).some(([index, point]) =>
        Number(index) !== exceptIndex && String(point.id).trim().toLowerCase() === id.toLowerCase());
}

function getNextManualId() {
    let number = 1;
    while (isHoleIdTaken(`M${number}`)) number++;
    return `M${number}`;
}

function confirmHolePlacement() {
    if (!placement) return;
    
    const id = document.getElementById('placementId').value.trim();
    const planText = document.getElementById('placementPlanLength').value.trim().replace(',', '.');
    const planLength = planText === '' ? null : Number(planText);
    
    if (!id) {
        showToast('Enter a hole ID.');
        return;
    }
    if (isHoleIdTaken(id, placement.index)) {
        showToast(`Hole ${id} already exists. Use a different ID.`);
        return;
    }
    if (planLength !== null && !(planLength > 0)) {
        showToast('Plan length must be a number above 0.');
        return;
    }
    
    const isNew = placement.index === null;
    const index = isNew ? chartData.ids.length : placement.index;
    const x = Number(placement.x.toFixed(3));
    const y = Number(placement.y.toFixed(3));
    
    // Row 0 of jsonData is the header
    jsonData[index + 1] = [id, x, y, null, planLength];
    chartData.ids[index] = id;
    chartData.xValues[index] = x;
    chartData.yValues[index] = y;
    chartData.planLengths[index] = planLength;
    storedValues[0][index] = { ...storedValues[0][index], id, x, y, planLength, manual: true };
    myChart.data.datasets[0].data[index] = { x, y, id };
    
    cancelHolePlacement();
    updateChartColors();
    updateLabelsIfVisible();
    showToast(isNew ? `Hole ${id} added. Tap it to enter values.` : `Hole ${id} updated.`);
}

function createManualHoleActions(index) {
    const actions = document.createElement('div');
    actions.className = 'text-box-actions';
    
    const moveButton = document.createElement('button');
    moveButton.textContent = 'Move';
    moveButton.addEventListener('click', () => startHolePlacement(index));
    
    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Delete';
    deleteButton.className = 'delete-hole';
    deleteButton.addEventListener('click', () => deleteManualHole(index));
    
    actions.append(moveButton, deleteButton);
    return actions;
}

function deleteManualHole(index) {
    const id = storedValues[0][index].id;
    if (!confirm(`Delete hole ${id} and its values?`)) return;
    
    closeMapSearch();
    // Entry boxes refer to holes by position, so save and close them first
    updateAllTextBoxValues();
    clearAllTextBoxes();
    hideKeypad();
    
    jsonData.splice(index + 1, 1);
    ['ids', 'xValues', 'yValues', 'planLengths'].forEach(key => chartData[key].splice(index, 1));
    myChart.data.datasets[0].data.splice(index, 1);
    
    const points = Object.values(storedValues[0]);
    points.splice(index, 1);
    storedValues[0] = { ...points };
    
    updateChartColors();
    updateLabelsIfVisible();
    showToast(`Hole ${id} deleted.`);
}

// When a new file is imported, offer to carry over holes that were added by hand
function getManualRowsToKeep(newData) {
    const importedIds = new Set(newData.slice(1).map(row => String(row?.[0]).trim().toLowerCase()));
    const rows = Object.entries(storedValues[0] || {})
        .filter(([, point]) => point.manual && !importedIds.has(String(point.id).toLowerCase()))
        .map(([index]) => ({ row: jsonData[Number(index) + 1] }));
    
    if (rows.length === 0) return [];
    return confirm(`Keep the ${rows.length} hole(s) you added manually?`) ? rows : [];
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

const PHOTO_MAX_SIZE = 1600; // longest side in pixels, keeps saved files and PDFs small

// Each photo: { dataUrl, width, height, caption }
let photos = [];

['photoCameraInput', 'photoFileInput'].forEach(id => {
    document.getElementById(id).addEventListener('change', handlePhotoFiles);
});
document.getElementById('closePhotos').addEventListener('click', closePhotosDialog);
document.getElementById('closePhotosButton').addEventListener('click', closePhotosDialog);
document.getElementById('photosDialog').addEventListener('click', function(event) {
    if (event.target === this) closePhotosDialog();
});

function openPhotosDialog() {
    renderPhotos();
    document.getElementById('photosDialog').style.display = 'block';
}

function closePhotosDialog() {
    document.getElementById('photosDialog').style.display = 'none';
}

async function handlePhotoFiles(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length === 0) return;
    
    showLoading(true);
    let failed = 0;
    for (const file of files) {
        try {
            photos.push(await preparePhoto(file));
        } catch (error) {
            console.error('Could not read photo:', file.name, error);
            failed++;
        }
    }
    showLoading(false);
    renderPhotos();
    
    const added = files.length - failed;
    showToast(failed
        ? `${added} photo(s) added. ${failed} could not be read; use JPG or PNG.`
        : `${added} photo(s) added. Save your progress to keep them.`);
}

function preparePhoto(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, PHOTO_MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.naturalWidth * scale);
            canvas.height = Math.round(img.naturalHeight * scale);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.8), width: canvas.width, height: canvas.height, caption: '' });
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Unsupported image'));
        };
        img.src = url;
    });
}

function renderPhotos() {
    document.getElementById('photosEmpty').style.display = photos.length ? 'none' : 'block';
    document.getElementById('photosGrid').replaceChildren(...photos.map((photo, index) => {
        const card = document.createElement('div');
        card.className = 'photo-card';
        
        const img = document.createElement('img');
        img.src = photo.dataUrl;
        img.alt = photo.caption || `Photo ${index + 1}`;
        
        const caption = document.createElement('input');
        caption.type = 'text';
        caption.maxLength = 90; // fits the two caption lines in the PDF
        caption.placeholder = 'Caption (e.g. hole ID)';
        caption.value = photo.caption;
        caption.addEventListener('input', () => { photo.caption = caption.value; });
        
        const removeButton = document.createElement('button');
        removeButton.className = 'close-button';
        removeButton.textContent = 'X';
        removeButton.title = 'Remove photo';
        removeButton.addEventListener('click', () => {
            if (!confirm('Remove this photo?')) return;
            photos.splice(photos.indexOf(photo), 1);
            renderPhotos();
        });
        
        card.append(img, caption, removeButton);
        return card;
    }));
}

function addPhotosToPDF(doc) {
    if (photos.length === 0) return;
    
    const margin = 15;
    const gap = 8;
    const cellWidth = 86;
    const imageHeight = 68;
    const captionLines = 2;
    const cellHeight = imageHeight + 5 + captionLines * 4.5 + 3;
    const perPage = 6;
    
    photos.forEach((photo, index) => {
        const slot = index % perPage;
        if (slot === 0) {
            doc.addPage('a4', 'portrait');
            doc.setTextColor(0);
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.text(index === 0 ? 'Photos' : 'Photos (continued)', 105, 18, { align: 'center' });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
        }
        
        const cellX = margin + (slot % 2) * (cellWidth + gap);
        const cellY = 26 + Math.floor(slot / 2) * cellHeight;
        const scale = Math.min(cellWidth / photo.width, imageHeight / photo.height);
        const width = photo.width * scale;
        const height = photo.height * scale;
        
        doc.addImage(photo.dataUrl, 'JPEG', cellX + (cellWidth - width) / 2, cellY + (imageHeight - height), width, height);
        
        const caption = photo.caption.trim() ? `${index + 1}. ${photo.caption.trim()}` : `Photo ${index + 1}`;
        const lines = doc.splitTextToSize(caption, cellWidth).slice(0, captionLines);
        doc.text(lines, cellX + cellWidth / 2, cellY + imageHeight + 5, { align: 'center' });
    });
}

// Comments and photos describe one pattern. Ask before they carry over to another.
function offerToClearNotes() {
    const div = document.createElement('div');
    div.innerHTML = userComments;
    const parts = [];
    if (div.textContent.trim()) parts.push('comments');
    if (photos.length) parts.push(`${photos.length} photo(s)`);
    if (parts.length === 0) return;
    
    if (!confirm(`Keep the current ${parts.join(' and ')} with the new file? Choose Cancel to clear them.`)) {
        userComments = '';
        photos = [];
        saveToIndexedDB('userComments', '');
    }
}

// ---------------------------------------------------------------------------
// Map search
// ---------------------------------------------------------------------------

const MAP_SEARCH_LIMIT = 20;

// The hole found on the map: { index, ring }
let foundHole = null;

document.getElementById('findHoleButton').addEventListener('click', toggleMapSearch);
document.getElementById('mapSearchClose').addEventListener('click', closeMapSearch);
document.getElementById('mapSearchInput').addEventListener('input', renderMapSearchResults);
document.getElementById('mapSearchInput').addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMapSearch();
    if (event.key === 'Enter') {
        const matches = findHoles(event.target.value);
        if (matches.length) showHoleOnMap(matches[0]);
    }
});

function toggleMapSearch() {
    if (tableVisible) {
        document.getElementById('tableSearch').focus();
        return;
    }
    const panel = document.getElementById('mapSearch');
    if (panel.style.display !== 'none') {
        closeMapSearch();
        return;
    }
    if (!myChart) {
        showToast('Import a drill hole file first.');
        return;
    }
    hideKeypad();
    panel.style.display = 'block';
    document.getElementById('findHoleButton').classList.add('active');
    document.getElementById('mapSearchInput').focus();
}

function closeMapSearch() {
    document.getElementById('mapSearch').style.display = 'none';
    document.getElementById('mapSearchInput').value = '';
    document.getElementById('mapSearchResults').replaceChildren();
    document.getElementById('findHoleButton').classList.remove('active');
    clearFoundHole();
}

// Indexes of matching holes: exact ID first, then IDs that start with the text, then the rest
function findHoles(text) {
    const query = text.trim().toLowerCase();
    if (!query) return [];
    const rank = id => id === query ? 0 : id.startsWith(query) ? 1 : 2;
    return Object.entries(storedValues[0] || {})
        .map(([index, point]) => ({ index: Number(index), id: String(point.id ?? '').trim().toLowerCase() }))
        .filter(({ id }) => id.includes(query))
        .sort((a, b) => rank(a.id) - rank(b.id) || a.index - b.index)
        .map(({ index }) => index);
}

function renderMapSearchResults() {
    clearFoundHole();
    const text = document.getElementById('mapSearchInput').value;
    const matches = findHoles(text);
    const items = matches.slice(0, MAP_SEARCH_LIMIT).map(index => {
        const button = document.createElement('button');
        button.textContent = `Hole ${storedValues[0][index].id}`;
        button.addEventListener('click', () => showHoleOnMap(index));
        return button;
    });
    
    const note = !text.trim() ? '' :
        matches.length === 0 ? 'No hole with that ID.' :
        matches.length > MAP_SEARCH_LIMIT ? `${matches.length - MAP_SEARCH_LIMIT} more. Keep typing to narrow it down.` : '';
    if (note) {
        const p = document.createElement('p');
        p.textContent = note;
        items.push(p);
    }
    document.getElementById('mapSearchResults').replaceChildren(...items);
}

function showHoleOnMap(index) {
    clearFoundHole();
    const input = document.getElementById('mapSearchInput');
    input.value = storedValues[0][index].id;
    input.blur(); // put the device keyboard away
    document.getElementById('mapSearchResults').replaceChildren();
    
    const ring = document.createElement('div');
    ring.className = 'found-ring';
    document.querySelector('.chart-container').appendChild(ring);
    foundHole = { index, ring };
    
    // Centre the hole, zoomed in to at least 40% of the pattern
    const bounds = getPatternBounds();
    ['x', 'y'].forEach(axis => {
        const scale = myChart.scales[axis];
        const span = Math.min(scale.max - scale.min, (bounds[axis].max - bounds[axis].min) * 0.4);
        const centre = Number(storedValues[0][index][axis]);
        myChart.zoomScale(axis, { min: centre - span / 2, max: centre + span / 2 }, 'none');
    });
    positionFoundRing();
    updateLabelsIfVisible();
}

function clearFoundHole() {
    foundHole?.ring.remove();
    foundHole = null;
}

// Runs after every chart render, so the ring follows panning and zooming
function positionFoundRing() {
    const point = foundHole && storedValues[0]?.[foundHole.index];
    if (!point || !myChart) return;
    const x = myChart.scales.x.getPixelForValue(point.x);
    const y = myChart.scales.y.getPixelForValue(point.y);
    const area = myChart.chartArea;
    const size = pointRadius * 2 + 22;
    Object.assign(foundHole.ring.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${size}px`,
        height: `${size}px`,
        display: x >= area.left && x <= area.right && y >= area.top && y <= area.bottom ? '' : 'none'
    });
}
