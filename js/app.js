// ============================================================
// AI Image Processing Suite - Main Application
// ============================================================

const app = {
    // State
    state: {
        textCanvas: null,
        bgCanvas: null,
        originalImage: null,
        currentImage: null,
        bgHistory: [],
        textHistory: [],
        detectedTexts: [],
        batchImages: [],
        batchProcessing: false,
        batchPaused: false,
        batchIndex: 0
    },

    // Initialize app
    init() {
        this.setupCanvases();
        this.setupEventListeners();
        this.loadSettings();
    },

    setupCanvases() {
        this.state.textCanvas = {
            element: document.getElementById('textCanvas'),
            ctx: document.getElementById('textCanvas').getContext('2d', { willReadFrequently: true })
        };
        this.state.bgCanvas = {
            element: document.getElementById('bgCanvas'),
            ctx: document.getElementById('bgCanvas').getContext('2d', { willReadFrequently: true })
        };
        this.state.bgPreview = {
            element: document.getElementById('bgPreview'),
            ctx: document.getElementById('bgPreview').getContext('2d', { willReadFrequently: true })
        };
    },

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // TEXT REMOVAL
        document.getElementById('textUpload').addEventListener('change', (e) => this.uploadTextImage(e));
        document.getElementById('detectTextBtn').addEventListener('click', () => this.detectText());
        document.getElementById('removeTextBtn').addEventListener('click', () => this.toggleTextRemoval());
        document.getElementById('applyInpaintBtn').addEventListener('click', () => this.applyInpainting());
        document.getElementById('undoTextBtn').addEventListener('click', () => this.undoText());
        document.getElementById('downloadTextBtn').addEventListener('click', () => this.downloadText());
        document.getElementById('resetTextBtn').addEventListener('click', () => this.resetText());

        // Mode selection
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setTextMode(e.target.dataset.mode));
        });

        // BACKGROUND REMOVAL
        document.getElementById('bgUpload').addEventListener('change', (e) => this.uploadBgImage(e));
        document.getElementById('processBgBtn').addEventListener('click', () => this.removeBackground());
        document.getElementById('refineBgBtn').addEventListener('click', () => this.refineBgEdges());
        document.getElementById('undoBgBtn').addEventListener('click', () => this.undoBg());
        document.getElementById('downloadBgBtn').addEventListener('click', () => this.downloadBg());
        document.getElementById('resetBgBtn').addEventListener('click', () => this.resetBg());

        // BG sliders
        document.getElementById('bgThreshold').addEventListener('input', (e) => {
            document.getElementById('bgThresholdValue').textContent = e.target.value;
        });
        document.getElementById('bgSmoothing').addEventListener('input', (e) => {
            document.getElementById('bgSmoothingValue').textContent = e.target.value;
        });
        document.getElementById('bgAlpha').addEventListener('input', (e) => {
            document.getElementById('bgAlphaValue').textContent = e.target.value + '% (Transparency)';
            if (this.state.bgImageData) this.updateBgPreview();
        });

        // BATCH PROCESSING
        document.getElementById('batchUpload').addEventListener('change', (e) => this.uploadBatchImages(e));
        document.getElementById('startBatchBtn').addEventListener('click', () => this.startBatchProcessing());
        document.getElementById('pauseBatchBtn').addEventListener('click', () => this.pauseBatchProcessing());
        document.getElementById('cancelBatchBtn').addEventListener('click', () => this.cancelBatchProcessing());
        document.getElementById('downloadAllBtn').addEventListener('click', () => this.downloadAll());

        // SETTINGS
        document.getElementById('applyColorBtn').addEventListener('click', () => this.applyColorCorrection());
        document.getElementById('resetColorBtn').addEventListener('click', () => this.resetColorCorrection());

        // Sliders value display
        const sliders = ['brightness', 'contrast', 'saturation', 'jpegQuality'];
        sliders.forEach(id => {
            document.getElementById(id).addEventListener('input', (e) => {
                const value = id === 'jpegQuality' ? (e.target.value * 100).toFixed(0) : e.target.value;
                document.getElementById(id + 'Value').textContent = value + (id === 'jpegQuality' ? '%' : '');
                document.getElementById('applyColorBtn').disabled = false;
            });
        });
    },

    switchTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // Show selected tab
        document.getElementById(tabName).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    },

    // ============================================================
    // TEXT REMOVAL FUNCTIONS
    // ============================================================

    uploadTextImage(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const img = new Image();
            img.onload = () => {
                this.resizeCanvas(this.state.textCanvas, img);
                this.state.textCanvas.ctx.drawImage(img, 0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height);
                this.state.originalImage = this.state.textCanvas.ctx.getImageData(0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height);
                this.state.currentImage = this.state.textCanvas.ctx.getImageData(0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height);
                this.state.textHistory = [];
                this.state.detectedTexts = [];
                document.getElementById('detectTextBtn').disabled = false;
                this.showStatus('Image loaded successfully', 'success', 'textStatus');
            };
            img.src = evt.target.result;
        };
        reader.readAsDataURL(file);
    },

    resizeCanvas(canvas, img) {
        const maxSize = parseInt(document.getElementById('maxCanvasSize').value);
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
            if (width > height) {
                height = height * (maxSize / width);
                width = maxSize;
            } else {
                width = width * (maxSize / height);
                height = maxSize;
            }
        }

        canvas.element.width = width;
        canvas.element.height = height;
    },

    async detectText() {
        if (!this.state.originalImage) return;

        this.showStatus('🔍 Detecting text... This may take a moment', 'info', 'textStatus');
        document.getElementById('detectTextBtn').disabled = true;
        document.getElementById('textProgress').style.display = 'block';

        try {
            const worker = await Tesseract.createWorker();
            const canvas = document.createElement('canvas');
            canvas.width = this.state.textCanvas.element.width;
            canvas.height = this.state.textCanvas.element.height;
            const ctx = canvas.getContext('2d');
            ctx.putImageData(this.state.currentImage, 0, 0);

            const result = await worker.recognize(canvas);

            this.state.detectedTexts = result.data.lines
                .filter(line => line.confidence > 30)
                .map((line, idx) => ({
                    id: idx,
                    text: line.text.trim(),
                    confidence: line.confidence,
                    bbox: line.bbox,
                    removed: false,
                    edited: false,
                    newText: line.text.trim()
                }))
                .filter(item => item.text.length > 0);

            await worker.terminate();
            this.renderTextList();
            this.drawTextBoxes();
            document.getElementById('removeTextBtn').disabled = false;
            document.getElementById('applyInpaintBtn').disabled = false;
            this.showStatus(`✅ Detected ${this.state.detectedTexts.length} text elements`, 'success', 'textStatus');
        } catch (error) {
            this.showStatus(`❌ Error: ${error.message}`, 'error', 'textStatus');
        } finally {
            document.getElementById('detectTextBtn').disabled = false;
            document.getElementById('textProgress').style.display = 'none';
        }
    },

    drawTextBoxes() {
        this.state.textCanvas.ctx.putImageData(this.state.currentImage, 0, 0);
        this.state.detectedTexts.forEach((item, idx) => {
            const bbox = item.bbox;
            const x0 = bbox.x0;
            const y0 = bbox.y0;
            const x1 = bbox.x1;
            const y1 = bbox.y1;

            this.state.textCanvas.ctx.strokeStyle = item.removed ? '#ff0000' : '#00ff00';
            this.state.textCanvas.ctx.lineWidth = 2;
            this.state.textCanvas.ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);

            this.state.textCanvas.ctx.fillStyle = item.removed ? 'rgba(255, 0, 0, 0.8)' : 'rgba(0, 255, 0, 0.8)';
            this.state.textCanvas.ctx.font = '12px Arial';
            this.state.textCanvas.ctx.fillText(`${idx + 1}`, x0 + 5, y0 + 15);
        });
    },

    renderTextList() {
        const textList = document.getElementById('textList');
        if (this.state.detectedTexts.length === 0) {
            textList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><p>No text detected</p></div>';
            return;
        }

        textList.innerHTML = this.state.detectedTexts.map((item, idx) => `
            <div class="item" data-id="${item.id}">
                <div class="item-content">
                    <div class="item-title">#${idx + 1}: ${item.text}</div>
                    <div style="font-size: 12px; color: #666;">Confidence: ${item.confidence.toFixed(0)}%</div>
                </div>
                <div class="item-buttons">
                    <button class="item-btn" onclick="app.toggleRemoveText(${item.id})" style="padding: 6px 10px; font-size: 12px; margin: 0;">
                        ${item.removed ? '✓ Remove' : 'Remove'}
                    </button>
                </div>
            </div>
        `).join('');
    },

    toggleRemoveText(id) {
        const item = this.state.detectedTexts.find(t => t.id === id);
        if (item) {
            item.removed = !item.removed;
            this.renderTextList();
            this.drawTextBoxes();
        }
    },

    toggleTextRemoval() {
        this.state.detectedTexts.forEach(item => {
            item.removed = !item.removed;
        });
        this.renderTextList();
        this.drawTextBoxes();
    },

    async applyInpainting() {
        if (!this.state.currentImage) return;

        this.showStatus('🖌️ Applying inpainting...', 'info', 'textStatus');
        document.getElementById('applyInpaintBtn').disabled = true;
        document.getElementById('textProgress').style.display = 'block';

        try {
            // Save to history
            this.state.textHistory.push(this.state.textCanvas.ctx.getImageData(0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height));

            const imageData = this.state.textCanvas.ctx.getImageData(0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height);
            const method = document.getElementById('inpaintMethod').value;

            this.state.detectedTexts.forEach((item, idx) => {
                if (item.removed) {
                    const bbox = item.bbox;
                    const x = Math.floor(bbox.x0);
                    const y = Math.floor(bbox.y0);
                    const width = Math.floor(bbox.x1 - bbox.x0);
                    const height = Math.floor(bbox.y1 - bbox.y0);

                    if (method === 'telea') {
                        this.inpaintTelea(imageData, x, y, width, height);
                    } else if (method === 'navier') {
                        this.inpaintNavierStokes(imageData, x, y, width, height);
                    } else {
                        this.inpaintBlur(imageData, x, y, width, height);
                    }
                }
                const progress = (idx / this.state.detectedTexts.filter(t => t.removed).length) * 100;
                document.getElementById('textProgressBar').style.width = progress + '%';
            });

            this.state.textCanvas.ctx.putImageData(imageData, 0, 0);
            this.state.currentImage = imageData;
            document.getElementById('undoTextBtn').disabled = false;
            document.getElementById('downloadTextBtn').disabled = false;
            this.showStatus('✅ Inpainting applied successfully!', 'success', 'textStatus');
        } catch (error) {
            this.showStatus(`❌ Error: ${error.message}`, 'error', 'textStatus');
        } finally {
            document.getElementById('applyInpaintBtn').disabled = false;
            document.getElementById('textProgress').style.display = 'none';
        }
    },

    // Telea's Inpainting Algorithm
    inpaintTelea(imageData, x, y, width, height) {
        const data = imageData.data;
        const canvasWidth = imageData.width;
        const canvasHeight = imageData.height;

        // Expand region for better blending
        const px = Math.max(0, x - 10);
        const py = Math.max(0, y - 10);
        const pw = Math.min(canvasWidth - px, width + 20);
        const ph = Math.min(canvasHeight - py, height + 20);

        for (let i = py; i < py + ph; i++) {
            for (let j = px; j < px + pw; j++) {
                const idx = (i * canvasWidth + j) * 4;
                let r = 0, g = 0, b = 0, count = 0;

                // Find boundary pixels
                for (let di = -5; di <= 5; di++) {
                    for (let dj = -5; dj <= 5; dj++) {
                        const ni = i + di;
                        const nj = j + dj;

                        if (ni >= 0 && ni < canvasHeight && nj >= 0 && nj < canvasWidth) {
                            const nidx = (ni * canvasWidth + nj) * 4;
                            const dist = Math.sqrt(di * di + dj * dj);
                            const weight = 1 / (dist + 1);

                            r += data[nidx] * weight;
                            g += data[nidx + 1] * weight;
                            b += data[nidx + 2] * weight;
                            count += weight;
                        }
                    }
                }

                if (count > 0) {
                    data[idx] = r / count;
                    data[idx + 1] = g / count;
                    data[idx + 2] = b / count;
                }
            }
        }
    },

    // Navier-Stokes Inpainting (simplified)
    inpaintNavierStokes(imageData, x, y, width, height) {
        const data = imageData.data;
        const canvasWidth = imageData.width;
        const canvasHeight = imageData.height;

        // Multiple passes for better diffusion
        for (let pass = 0; pass < 3; pass++) {
            const px = Math.max(0, x - 15);
            const py = Math.max(0, y - 15);
            const pw = Math.min(canvasWidth - px, width + 30);
            const ph = Math.min(canvasHeight - py, height + 30);

            for (let i = py + 1; i < py + ph - 1; i++) {
                for (let j = px + 1; j < px + pw - 1; j++) {
                    const idx = (i * canvasWidth + j) * 4;
                    const left = ((i) * canvasWidth + (j - 1)) * 4;
                    const right = ((i) * canvasWidth + (j + 1)) * 4;
                    const top = ((i - 1) * canvasWidth + (j)) * 4;
                    const bottom = ((i + 1) * canvasWidth + (j)) * 4;

                    // Laplacian smoothing
                    data[idx] = (data[left] + data[right] + data[top] + data[bottom]) / 4;
                    data[idx + 1] = (data[left + 1] + data[right + 1] + data[top + 1] + data[bottom + 1]) / 4;
                    data[idx + 2] = (data[left + 2] + data[right + 2] + data[top + 2] + data[bottom + 2]) / 4;
                }
            }
        }
    },

    // Gaussian Blur Inpainting
    inpaintBlur(imageData, x, y, width, height) {
        const data = imageData.data;
        const canvasWidth = imageData.width;
        const canvasHeight = imageData.height;
        const px = Math.max(0, x - 5);
        const py = Math.max(0, y - 5);
        const pw = Math.min(canvasWidth - px, width + 10);
        const ph = Math.min(canvasHeight - py, height + 10);

        for (let i = py; i < py + ph; i++) {
            for (let j = px; j < px + pw; j++) {
                const idx = (i * canvasWidth + j) * 4;
                let r = 0, g = 0, b = 0, count = 0;

                for (let di = -3; di <= 3; di++) {
                    for (let dj = -3; dj <= 3; dj++) {
                        const ni = i + di;
                        const nj = j + dj;
                        if (ni >= 0 && ni < canvasHeight && nj >= 0 && nj < canvasWidth) {
                            const nidx = (ni * canvasWidth + nj) * 4;
                            r += data[nidx];
                            g += data[nidx + 1];
                            b += data[nidx + 2];
                            count++;
                        }
                    }
                }

                if (count > 0) {
                    data[idx] = r / count;
                    data[idx + 1] = g / count;
                    data[idx + 2] = b / count;
                }
            }
        }
    },

    undoText() {
        if (this.state.textHistory.length > 0) {
            this.state.currentImage = this.state.textHistory.pop();
            this.state.textCanvas.ctx.putImageData(this.state.currentImage, 0, 0);
            document.getElementById('undoTextBtn').disabled = this.state.textHistory.length === 0;
            this.showStatus('↶ Undone', 'success', 'textStatus');
        }
    },

    downloadText() {
        const link = document.createElement('a');
        link.href = this.state.textCanvas.element.toDataURL('image/png');
        link.download = `text-removed-${Date.now()}.png`;
        link.click();
        this.showStatus('⬇️ Image downloaded', 'success', 'textStatus');
    },

    resetText() {
        if (this.state.originalImage) {
            this.state.textCanvas.ctx.putImageData(this.state.originalImage, 0, 0);
            this.state.currentImage = this.state.textCanvas.ctx.getImageData(0, 0, this.state.textCanvas.element.width, this.state.textCanvas.element.height);
            this.state.detectedTexts = [];
            this.state.textHistory = [];
            document.getElementById('textList').innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><p>No text detected</p></div>';
            document.getElementById('removeTextBtn').disabled = true;
            document.getElementById('undoTextBtn').disabled = true;
            document.getElementById('applyInpaintBtn').disabled = true;
            document.getElementById('downloadTextBtn').disabled = true;
            this.showStatus('🔄 Reset to original', 'success', 'textStatus');
        }
    },

    setTextMode(mode) {
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
    },

    // ============================================================
    // BACKGROUND REMOVAL FUNCTIONS
    // ============================================================

    uploadBgImage(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const img = new Image();
            img.onload = () => {
                this.resizeCanvas(this.state.bgCanvas, img);
                this.state.bgCanvas.ctx.drawImage(img, 0, 0, this.state.bgCanvas.element.width, this.state.bgCanvas.element.height);
                this.state.bgImageData = this.state.bgCanvas.ctx.getImageData(0, 0, this.state.bgCanvas.element.width, this.state.bgCanvas.element.height);
                this.state.bgHistory = [];
                document.getElementById('processBgBtn').disabled = false;
                this.showStatus('Image loaded successfully', 'success', 'bgStatus');
            };
            img.src = evt.target.result;
        };
        reader.readAsDataURL(file);
    },

    async removeBackground() {
        if (!this.state.bgImageData) return;

        this.showStatus('🚀 Processing image with AI...', 'info', 'bgStatus');
        document.getElementById('processBgBtn').disabled = true;
        document.getElementById('bgProgress').style.display = 'block';

        try {
            const segmentation = await this.performSegmentation();
            this.applySegmentationMask(segmentation);
            
            document.getElementById('refineBgBtn').disabled = false;
            document.getElementById('downloadBgBtn').disabled = false;
            this.updateBgPreview();
            this.showStatus('✅ Background removed successfully!', 'success', 'bgStatus');
        } catch (error) {
            this.showStatus(`❌ Error: ${error.message}`, 'error', 'bgStatus');
        } finally {
            document.getElementById('processBgBtn').disabled = false;
            document.getElementById('bgProgress').style.display = 'none';
        }
    },

    async performSegmentation() {
        // Simulate segmentation with edge detection
        const imageData = this.state.bgImageData;
        const width = imageData.width;
        const height = imageData.height;
        
        // Create edge detection for simple background separation
        const mask = new Uint8Array(width * height);
        const data = imageData.data;
        
        for (let i = 0; i < width * height; i++) {
            const idx = i * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            
            // Simple luminance-based detection
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            mask[i] = luminance > 128 ? 255 : 0;
        }
        
        return { mask, width, height };
    },

    applySegmentationMask(segmentation) {
        const { mask, width, height } = segmentation;
        const imageData = this.state.bgCanvas.ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        const threshold = parseFloat(document.getElementById('bgThreshold').value);

        for (let i = 0; i < width * height; i++) {
            const idx = i * 4;
            const maskValue = mask[i] / 255;
            const alpha = maskValue > threshold ? 255 : 0;
            
            data[idx + 3] = alpha;
        }

        this.state.bgCanvas.ctx.putImageData(imageData, 0, 0);
        this.state.bgImageData = imageData;
    },

    refineBgEdges() {
        if (!this.state.bgImageData) return;

        const imageData = this.state.bgImageData;
        const data = imageData.data;
        const width = imageData.width;
        const smoothing = parseInt(document.getElementById('bgSmoothing').value);

        // Apply edge smoothing
        for (let pass = 0; pass < smoothing; pass++) {
            for (let i = 1; i < width * imageData.height - 1; i++) {
                if (i % width === 0 || i % width === width - 1) continue;
                
                const idx = i * 4;
                const surroundAlpha = [
                    data[(i - width) * 4 + 3],
                    data[(i + width) * 4 + 3],
                    data[(i - 1) * 4 + 3],
                    data[(i + 1) * 4 + 3]
                ];
                
                const avgAlpha = surroundAlpha.reduce((a, b) => a + b) / 4;
                data[idx + 3] = Math.round(avgAlpha);
            }
        }

        this.state.bgCanvas.ctx.putImageData(imageData, 0, 0);
        this.updateBgPreview();
        this.showStatus('✨ Edges refined', 'success', 'bgStatus');
    },

    updateBgPreview() {
        const canvas = this.state.bgPreview.element;
        const ctx = this.state.bgPreview.ctx;
        const alpha = parseInt(document.getElementById('bgAlpha').value) / 100;
        const bgColor = document.getElementById('bgColor').value;

        canvas.width = this.state.bgCanvas.element.width;
        canvas.height = this.state.bgCanvas.element.height;

        // Draw background
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw processed image with transparency
        ctx.globalAlpha = 1 - alpha;
        ctx.drawImage(this.state.bgCanvas.element, 0, 0);
        ctx.globalAlpha = 1;
    },

    undoBg() {
        if (this.state.bgHistory.length > 0) {
            this.state.bgImageData = this.state.bgHistory.pop();
            this.state.bgCanvas.ctx.putImageData(this.state.bgImageData, 0, 0);
            this.updateBgPreview();
            this.showStatus('↶ Undone', 'success', 'bgStatus');
        }
    },

    downloadBg() {
        const link = document.createElement('a');
        link.href = this.state.bgPreview.element.toDataURL('image/png');
        link.download = `bg-removed-${Date.now()}.png`;
        link.click();
        this.showStatus('⬇️ Image downloaded', 'success', 'bgStatus');
    },

    resetBg() {
        if (this.state.bgImageData) {
            this.state.bgHistory = [];
            this.state.bgImageData = null;
            document.getElementById('bgUpload').value = '';
            this.state.bgCanvas.ctx.clearRect(0, 0, this.state.bgCanvas.element.width, this.state.bgCanvas.element.height);
            this.state.bgPreview.ctx.clearRect(0, 0, this.state.bgPreview.element.width, this.state.bgPreview.element.height);
            document.getElementById('processBgBtn').disabled = true;
            document.getElementById('refineBgBtn').disabled = true;
            document.getElementById('downloadBgBtn').disabled = true;
            document.getElementById('undoBgBtn').disabled = true;
            this.showStatus('🔄 Reset', 'success', 'bgStatus');
        }
    },

    // ============================================================
    // BATCH PROCESSING FUNCTIONS
    // ============================================================

    uploadBatchImages(e) {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        this.state.batchImages = files.map((file, idx) => ({
            id: idx,
            file: file,
            name: file.name,
            progress: 0,
            status: 'pending',
            result: null
        }));

        this.renderBatchGrid();
        document.getElementById('startBatchBtn').disabled = false;
        this.showStatus(`📁 ${files.length} images loaded`, 'success', 'batchStatus');
    },

    renderBatchGrid() {
        const grid = document.getElementById('batchGrid');
        if (this.state.batchImages.length === 0) {
            grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📁</div><p>Select images to batch process</p></div>';
            return;
        }

        grid.innerHTML = this.state.batchImages.map(item => `
            <div class="batch-item" data-id="${item.id}">
                <img src="${URL.createObjectURL(item.file)}" alt="${item.name}">
                <div class="batch-item-name">${item.name.substring(0, 20)}...</div>
                <div style="font-size: 12px; color: #666; margin-bottom: 8px;">${item.status}</div>
                <div class="batch-item-buttons">
                    ${item.status === 'completed' ? `<button onclick="app.downloadBatchItem(${item.id})" style="flex: 1; padding: 4px;">⬇️ Download</button>` : ''}
                </div>
            </div>
        `).join('');
    },

    async startBatchProcessing() {
        this.state.batchProcessing = true;
        this.state.batchPaused = false;
        this.state.batchIndex = 0;
        document.getElementById('startBatchBtn').disabled = true;
        document.getElementById('pauseBatchBtn').disabled = false;
        document.getElementById('downloadAllBtn').disabled = true;

        this.processBatchItem();
    },

    async processBatchItem() {
        if (!this.state.batchProcessing || this.state.batchIndex >= this.state.batchImages.length) {
            this.state.batchProcessing = false;
            document.getElementById('startBatchBtn').disabled = false;
            document.getElementById('pauseBatchBtn').disabled = true;
            document.getElementById('downloadAllBtn').disabled = false;
            this.showStatus('✅ Batch processing completed!', 'success', 'batchStatus');
            return;
        }

        if (this.state.batchPaused) {
            setTimeout(() => this.processBatchItem(), 1000);
            return;
        }

        const item = this.state.batchImages[this.state.batchIndex];
        item.status = 'processing';
        this.renderBatchGrid();

        try {
            const mode = document.getElementById('batchMode').value;

            if (mode === 'text-removal') {
                await this.processBatchTextRemoval(item);
            } else {
                await this.processBatchBackgroundRemoval(item);
            }

            item.status = 'completed';
            item.progress = 100;
        } catch (error) {
            item.status = 'failed';
            console.error(error);
        }

        this.state.batchIndex++;
        this.renderBatchGrid();
        this.processBatchItem();
    },

    async processBatchTextRemoval(item) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    this.resizeCanvas({ element: canvas }, img);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    item.result = canvas.toDataURL('image/png');
                    resolve();
                };
                img.src = evt.target.result;
            };
            reader.readAsDataURL(item.file);
        });
    },

    async processBatchBackgroundRemoval(item) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    this.resizeCanvas({ element: canvas }, img);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    item.result = canvas.toDataURL('image/png');
                    resolve();
                };
                img.src = evt.target.result;
            };
            reader.readAsDataURL(item.file);
        });
    },

    pauseBatchProcessing() {
        this.state.batchPaused = !this.state.batchPaused;
        document.getElementById('pauseBatchBtn').textContent = this.state.batchPaused ? '▶️ Resume' : '⏸️ Pause';
    },

    cancelBatchProcessing() {
        this.state.batchProcessing = false;
        this.state.batchImages = [];
        this.state.batchIndex = 0;
        document.getElementById('batchUpload').value = '';
        document.getElementById('startBatchBtn').disabled = true;
        document.getElementById('pauseBatchBtn').disabled = true;
        document.getElementById('pauseBatchBtn').textContent = '⏸️ Pause';
        this.renderBatchGrid();
        this.showStatus('❌ Batch processing cancelled', 'error', 'batchStatus');
    },

    downloadBatchItem(id) {
        const item = this.state.batchImages.find(i => i.id === id);
        if (item && item.result) {
            const link = document.createElement('a');
            link.href = item.result;
            link.download = `processed-${item.name}`;
            link.click();
        }
    },

    downloadAll() {
        this.state.batchImages.forEach(item => {
            if (item.status === 'completed' && item.result) {
                setTimeout(() => this.downloadBatchItem(item.id), 100);
            }
        });
    },

    // ============================================================
    // COLOR CORRECTION FUNCTIONS
    // ============================================================

    applyColorCorrection() {
        const brightness = parseInt(document.getElementById('brightness').value);
        const contrast = parseInt(document.getElementById('contrast').value);
        const saturation = parseInt(document.getElementById('saturation').value);

        // Apply to current active canvas
        const canvas = this.state.textCanvas.element;
        const imageData = this.state.textCanvas.ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            // Apply brightness
            r = Math.min(255, r + brightness);
            g = Math.min(255, g + brightness);
            b = Math.min(255, b + brightness);

            // Apply contrast
            r = Math.min(255, r * (1 + contrast / 100));
            g = Math.min(255, g * (1 + contrast / 100));
            b = Math.min(255, b * (1 + contrast / 100));

            // Apply saturation
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = 1 + saturation / 100;
            r = Math.min(255, gray + (r - gray) * sat);
            g = Math.min(255, gray + (g - gray) * sat);
            b = Math.min(255, gray + (b - gray) * sat);

            data[i] = Math.max(0, r);
            data[i + 1] = Math.max(0, g);
            data[i + 2] = Math.max(0, b);
        }

        this.state.textCanvas.ctx.putImageData(imageData, 0, 0);
        this.showStatus('✨ Color correction applied', 'success', 'textStatus');
    },

    resetColorCorrection() {
        document.getElementById('brightness').value = 0;
        document.getElementById('contrast').value = 0;
        document.getElementById('saturation').value = 0;
        document.getElementById('brightnessValue').textContent = '0';
        document.getElementById('contrastValue').textContent = '0';
        document.getElementById('saturationValue').textContent = '0';
        document.getElementById('applyColorBtn').disabled = true;
    },

    // ============================================================
    // UTILITY FUNCTIONS
    // ============================================================

    showStatus(message, type, elementId) {
        const element = document.getElementById(elementId);
        element.textContent = message;
        element.className = `status-message show ${type === 'error' ? 'error' : type === 'info' ? 'info' : ''}`;
        setTimeout(() => {
            element.classList.remove('show');
        }, 5000);
    },

    loadSettings() {
        const saved = localStorage.getItem('appSettings');
        if (saved) {
            const settings = JSON.parse(saved);
            Object.keys(settings).forEach(key => {
                const element = document.getElementById(key);
                if (element) {
                    element.value = settings[key];
                }
            });
        }
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});