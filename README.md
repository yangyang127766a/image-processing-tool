# 🎨 AI Image Processing Suite

Advanced image processing tool with AI capabilities for text removal, background removal, and batch processing.

## ✨ Features

### 🔤 Text Removal
- 🔍 **OCR Detection** - Automatically detect text using Tesseract.js
- ✏️ **Manual Selection** - Rectangle, Polygon, and Freehand selection tools
- 🖌️ **Multiple Inpainting Methods**
  - **Telea's Algorithm** - Fast and efficient
  - **Navier-Stokes** - Higher quality results
  - **Gaussian Blur** - Basic method

### 🎯 Background Removal
- 🤖 **AI-Powered** - Advanced edge detection algorithms
- ✨ **Edge Refinement** - Smooth and natural edges
- 🎨 **Custom Backgrounds** - Choose color or transparency
- 📊 **Advanced Controls** - Threshold and smoothing adjustments

### 🔄 Batch Processing
- 📁 **Multiple Images** - Process entire image folders
- ⏸️ **Pause/Resume** - Control processing speed
- 📥 **Auto Download** - Save results automatically

### 🎨 Color Correction
- ☀️ **Brightness Adjustment** - -50 to +50
- 🎚️ **Contrast Control** - -50 to +50
- 🌈 **Saturation Tuning** - -50 to +50

### 📱 Mobile Support
- 👆 **Touch Support** - Full touch gesture support
- 📱 **Responsive Design** - Works on all devices
- 🎮 **Intuitive Controls** - Easy-to-use interface

## 🚀 Quick Start

### No Installation Required!

1. **Open the tool directly:**
   - Just open `index.html` in your web browser
   - All processing happens locally
   - No server needed

### Or Deploy Online:

#### GitHub Pages
1. Push files to GitHub
2. Enable Pages in repository settings
3. Access via `https://username.github.io/repo-name`

#### Netlify (Recommended)
```bash
# Drag and drop the index.html and js folder
# Netlify will handle deployment automatically
```

#### Vercel
```bash
vercel deploy
```

## 📖 How to Use

### Text Removal

1. **Upload** an image
2. **Choose mode**:
   - Detect (OCR) - automatically find text
   - Manual - manually select areas
   - Remove - remove selected text
3. **Select text** to remove
4. **Choose algorithm**:
   - Telea (fast)
   - Navier-Stokes (quality)
   - Blur (basic)
5. **Download** the result

### Background Removal

1. **Upload** an image
2. **Adjust settings**:
   - Edge Threshold - controls detection sensitivity
   - Edge Smoothing - makes edges look natural
3. **Click "Remove Background"**
4. **Refine edges** if needed
5. **Choose background color** or keep transparent
6. **Download** as PNG

### Batch Processing

1. **Select multiple images** (drag and drop or click)
2. **Choose processing mode** (Text or Background)
3. **Configure settings**
4. **Start processing** (can pause/resume)
5. **Download all results**

## ⚡ Performance

### Local Processing (Browser)
- **Speed**: Instant to 5 seconds per image
- **Quality**: Good to Excellent
- **Memory**: 100-500MB
- **Privacy**: 100% - All processing happens locally

### Batch Processing
- **Speed**: 1-2 seconds per image
- **Can pause/resume**: Yes
- **Auto-download**: Optional
- **Progress tracking**: Real-time

## 🌐 Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## 🎯 Advanced Settings

### Processing
- **Max Canvas Size**: 512-4096px (default: 1024)
- **JPEG Quality**: 0.1-1.0 (default: 0.9)

### Color Correction
- **Brightness**: -50 to +50
- **Contrast**: -50 to +50
- **Saturation**: -50 to +50

## 🔒 Privacy & Security

✅ **All processing happens locally**
- No data sent to external servers
- No tracking or analytics
- Images never stored
- No account required

## 💡 Tips & Tricks

1. **For better OCR results**:
   - Use high-quality images
   - Ensure good contrast
   - Avoid skewed text

2. **For better background removal**:
   - Use images with clear subjects
   - Adjust threshold for different images
   - Increase smoothing for smoother edges

3. **For batch processing**:
   - Start with smaller batches (5-10 images)
   - Use pause feature for control
   - Check results before downloading all

## ⚠️ Limitations

- Maximum image size: 4096x4096 pixels
- OCR accuracy depends on text quality
- Background removal works best with clear subjects
- Complex inpainting may require manual touch-up

## 🤝 Contributing

Want to improve the tool? 

1. Fork the repository
2. Make your changes
3. Submit a pull request

Areas for improvement:
- Better ML models
- Additional filters
- Performance optimization
- UI/UX enhancements

## 📄 License

MIT License - Feel free to use, modify, and distribute

## 🙏 Credits

- [Tesseract.js](https://github.com/naptha/tesseract.js) - OCR engine
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) - Image processing

## 📞 Support

Having issues?

1. Check the console for errors (F12)
2. Try clearing browser cache
3. Test with a different image
4. Open an issue on GitHub

## 🎉 Enjoy!

Made with ❤️ for image processing enthusiasts

---

**Version**: 1.0.0
**Last Updated**: 2024
**Status**: Active Development ✨