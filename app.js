// app.js - behavior for the Batch Filenames → CSV tool
(function(){
  // DOM elements
  const pasteArea = document.getElementById('paste-area');
  const fileInput = document.getElementById('file-input');
  const btnFiles = document.getElementById('btn-files');
  const btnPaste = document.getElementById('btn-paste');
  const dropZone = document.getElementById('drop-zone');
  const delimiterEl = document.getElementById('delimiter');
  const customDelimContainer = document.getElementById('custom-delim-container');
  const customDelim = document.getElementById('custom-delim');
  const trimEl = document.getElementById('trim');
  const quoteEl = document.getElementById('quote');
  const headerRow = document.getElementById('header-row');
  const preview = document.getElementById('preview');
  const previewInfo = document.getElementById('preview-info');
  const clearAllBtn = document.getElementById('clear-all');
  const generateBtn = document.getElementById('generate');
  const copyBtn = document.getElementById('copy-clipboard');
  const downloadLink = document.getElementById('download-link');
  const fileCount = document.getElementById('file-count');
  const pasteContainer = document.getElementById('paste-container');

  // Application state
  let filenames = [];

  // UI mode switching
  btnFiles.addEventListener('click', () => {
    btnFiles.classList.add('active');
    btnPaste.classList.remove('active');
    pasteContainer.style.display = 'none';
    fileInput.style.display = 'block';
    fileInput.click();
  });
  
  btnPaste.addEventListener('click', () => {
    btnPaste.classList.add('active');
    btnFiles.classList.remove('active');
    pasteContainer.style.display = 'block';
    fileInput.style.display = 'none';
  });

  // File input handling
  fileInput.addEventListener('change', e => {
    const files = e.target.files;
    if (files.length > 0) {
      const list = Array.from(files).map(f => f.name);
      addFilenames(list);
      // Switch to paste mode to show the list
      btnPaste.click();
    }
  });

  // Drag & drop functionality
  ['dragenter', 'dragover'].forEach(ev => {
    dropZone.addEventListener(ev, e => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
  });
  
  ['dragleave', 'drop'].forEach(ev => {
    dropZone.addEventListener(ev, e => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    });
  });
  
  dropZone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const list = Array.from(files).map(f => f.name);
      addFilenames(list);
      // Switch to paste mode to show the list
      btnPaste.click();
    }
  });
  
  dropZone.addEventListener('click', () => {
    fileInput.click();
  });

  // Paste area parsing
  pasteArea.addEventListener('input', () => {
    const lines = pasteArea.value.split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0);
    
    filenames = lines;
    updateFileCount();
    renderPreview();
    updateButtonStates();
  });

  // Delimiter custom field
  delimiterEl.addEventListener('change', () => {
    if (delimiterEl.value === 'custom') {
      customDelimContainer.classList.remove('hidden');
    } else {
      customDelimContainer.classList.add('hidden');
    }
    renderPreview();
  });
  
  customDelim.addEventListener('input', renderPreview);
  trimEl.addEventListener('change', renderPreview);
  quoteEl.addEventListener('change', renderPreview);
  headerRow.addEventListener('input', renderPreview);

  // Clear all functionality
  clearAllBtn.addEventListener('click', () => {
    filenames = [];
    pasteArea.value = '';
    updateFileCount();
    renderPreview();
    updateButtonStates();
  });

  // Generate CSV
  generateBtn.addEventListener('click', () => {
    const csv = buildCSV();
    if (!csv) {
      showNotification('Nenhum dado para gerar.', 'warning');
      return;
    }
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    downloadLink.href = url;
    downloadLink.style.display = 'inline-block';
    downloadLink.click();
    
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    showNotification('CSV gerado com sucesso!', 'success');
  });

  // Copy to clipboard
  copyBtn.addEventListener('click', async () => {
    const csv = buildCSV();
    if (!csv) {
      showNotification('Nenhum dado para copiar.', 'warning');
      return;
    }
    
    try {
      await navigator.clipboard.writeText(csv);
      showNotification('CSV copiado para a área de transferência!', 'success');
      
      // Visual feedback
      copyBtn.textContent = 'Copiado!';
      setTimeout(() => {
        copyBtn.textContent = 'Copiar CSV';
      }, 2000);
    } catch (e) {
      showNotification('Falha ao copiar. Seu navegador pode não permitir acesso à área de transferência.', 'error');
    }
  });

  // Utility functions
  function addFilenames(list) {
    filenames = [...new Set([...filenames, ...list])]; // Unique & preserve order
    pasteArea.value = filenames.join('\n');
    updateFileCount();
    renderPreview();
    updateButtonStates();
  }

  function updateFileCount() {
    const count = filenames.length;
    fileCount.textContent = `${count} arquivo${count !== 1 ? 's' : ''} carregado${count !== 1 ? 's' : ''}`;
    
    if (count > 0) {
      clearAllBtn.style.display = 'block';
    } else {
      clearAllBtn.style.display = 'none';
    }
  }

  function updateButtonStates() {
    const hasFiles = filenames.length > 0;
    generateBtn.disabled = !hasFiles;
    copyBtn.disabled = !hasFiles;
    
    if (hasFiles) {
      generateBtn.classList.remove('btn');
      generateBtn.classList.add('btn', 'primary');
    } else {
      generateBtn.classList.remove('primary');
    }
  }

  function getDelimiter() {
    const v = delimiterEl.value;
    if (v === 'tab') return '\t';
    if (v === 'custom') return customDelim.value || '_';
    return v;
  }

  function splitName(name) {
    // Remove file extension
    const noExt = name.replace(/\.[^/.]+$/, '');
    const delim = getDelimiter();
    
    // If no delimiter or empty custom delimiter, return the whole name
    if (!delim || delim === '') return [noExt];
    
    // Split by delimiter
    return noExt.split(delim);
  }

  function renderPreview() {
    if (!filenames.length) {
      preview.innerHTML = `
        <div class="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14,2 14,8 20,8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10,9 9,9 8,9"></polyline>
          </svg>
          <p>Adicione arquivos para ver a pré-visualização</p>
        </div>
      `;
      previewInfo.textContent = 'Nenhum arquivo carregado';
      downloadLink.style.display = 'none';
      return;
    }
    
    const rows = filenames.slice(0, 30).map(fn => 
      splitName(fn).map(f => trimEl.checked ? f.trim() : f)
    );
    
    // Determine maximum number of columns
    const maxCols = Math.max(...rows.map(r => r.length));
    
    // Build table HTML
    let html = '<table><thead><tr>';
    
    // Add header row
    const headerText = headerRow.value ? 
      headerRow.value.split(',').map(h => h.trim()) : 
      Array.from({length: maxCols}, (_, i) => `Coluna ${i+1}`);
    
    for (let i = 0; i < maxCols; i++) {
      const th = headerText[i] || `Coluna ${i+1}`;
      html += `<th>${escapeHtml(th)}</th>`;
    }
    html += '</tr></thead><tbody>';
    
    // Add data rows
    rows.forEach(r => {
      html += '<tr>';
      for (let i = 0; i < maxCols; i++) {
        html += `<td>${escapeHtml(r[i] || '')}</td>`;
      }
      html += '</tr>';
    });
    html += '</tbody></table>';
    
    // Add info about truncated list
    if (filenames.length > 30) {
      html += `<div style="margin-top: 12px; font-size: 0.85rem; color: var(--muted); text-align: center;">Mostrando 30 de ${filenames.length} arquivos</div>`;
    }
    
    preview.innerHTML = html;
    previewInfo.textContent = `${filenames.length} arquivo${filenames.length !== 1 ? 's' : ''} carregado${filenames.length !== 1 ? 's' : ''}`;
    downloadLink.style.display = 'inline-block';
  }

  function buildCSV() {
    if (!filenames.length) return '';
    
    const delim = getDelimiter();
    const rows = filenames.map(fn => 
      splitName(fn).map(f => trimEl.checked ? f.trim() : f)
    );
    
    const maxCols = Math.max(...rows.map(r => r.length));
    const headerText = headerRow.value ? 
      headerRow.value.split(',').map(h => h.trim()).slice(0, maxCols) : 
      Array.from({length: maxCols}, (_, i) => `Coluna${i+1}`);
    
    const out = [];
    
    // Add header if provided
    if (headerRow.value.trim()) {
      out.push(headerText);
    }
    
    // Add data rows
    rows.forEach(r => {
      const row = [];
      for (let i = 0; i < maxCols; i++) {
        let cell = r[i] || '';
        
        // Apply quoting if needed
        if (quoteEl.checked) {
          cell = '"' + cell.replace(/"/g, '""') + '"';
        } else {
          // Escape quotes if present
          cell = cell.replace(/"/g, '""');
          // Add quotes if cell contains comma, newline, or quote
          if (cell.includes(',') || cell.includes('\n') || cell.includes('"')) {
            cell = '"' + cell + '"';
          }
        }
        
        row.push(cell);
      }
      out.push(row);
    });
    
    // Join with commas and newline
    return out.map(r => r.join(',')).join('\n');
  }

  function escapeHtml(s) {
    if (!s) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function showNotification(message, type) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles for notification
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      border-radius: 8px;
      color: white;
      font-weight: 500;
      z-index: 1000;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      max-width: 300px;
      animation: slideIn 0.3s ease;
    `;
    
    // Set background color based on type
    if (type === 'success') {
      notification.style.backgroundColor = '#10b981';
    } else if (type === 'warning') {
      notification.style.backgroundColor = '#f59e0b';
    } else {
      notification.style.backgroundColor = '#ef4444';
    }
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
    
    // Add CSS animations
    if (!document.querySelector('#notification-styles')) {
      const style = document.createElement('style');
      style.id = 'notification-styles';
      style.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  // Initial state
  renderPreview();
  updateButtonStates();
  
  // Keyboard accessibility for drop zone
  dropZone.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
})();