// ai-injector.js - Automatically injects prompt, attaches screenshot, and mounts the UIExtract AI Helper Dock
(() => {
  console.log('[UIExtract AI] AI Injector active on:', window.location.hostname);

  chrome.storage.local.get(['pending_ai_injection'], (result) => {
    if (chrome.runtime.lastError) return;
    const payload = result ? result.pending_ai_injection : null;
    if (!payload || !payload.prompt) return;

    // Verify timestamp (within last 90 seconds)
    const now = Date.now();
    if (now - payload.timestamp > 90000) {
      chrome.storage.local.remove('pending_ai_injection');
      return;
    }

    // Prevent duplicate injections on exact same URL if already completed
    if (payload.injected && payload.injectedUrl === window.location.href) {
      return;
    }

    console.log('[UIExtract AI] Found pending injection for:', payload.target);

    // Mount floating luxury helper dock so user has immediate visual thumbnail & manual fallbacks
    mountHelperDock(payload);

    // Run programmatic injection once DOM input is ready
    waitForInputAndInject(payload);
  });

  function waitForInputAndInject(payload) {
    let attempts = 0;
    const maxAttempts = 40; // 40 * 250ms = 10 seconds

    const interval = setInterval(() => {
      attempts++;
      const host = window.location.hostname;
      let injected = false;

      if (host.includes('claude.ai')) {
        injected = injectClaude(payload);
      } else if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) {
        injected = injectChatGPT(payload);
      } else if (host.includes('gemini.google.com')) {
        injected = injectGemini(payload);
      } else if (host.includes('aistudio.google.com')) {
        injected = injectAIStudio(payload);
      } else if (host.includes('lovable.dev')) {
        injected = injectLovable(payload);
      } else if (host.includes('v0.dev')) {
        injected = injectV0(payload);
      } else if (host.includes('bolt.new')) {
        injected = injectBolt(payload);
      } else if (host.includes('manus.im')) {
        injected = injectManus(payload);
      }

      if (injected) {
        clearInterval(interval);
        showSuccessToast('⚡ Design System & Screenshot auto-loaded into chat!');
        updateDockStatus('✔ Design prompt loaded! (Image ready on Ctrl+V)');

        // Mark as injected without destroying storage prematurely across redirect hops
        chrome.storage.local.set({
          pending_ai_injection: {
            ...payload,
            injected: true,
            injectedUrl: window.location.href
          }
        });

        // Graceful storage cleanup after 15 seconds
        setTimeout(() => {
          chrome.storage.local.remove('pending_ai_injection');
        }, 15000);
      } else if (attempts >= maxAttempts) {
        clearInterval(interval);
        console.log('[UIExtract AI] Chat input not found in time; Helper Dock ready for 1-click paste.');
        updateDockStatus('Ready! Drag thumbnail or press Ctrl+V to paste');
      }
    }, 250);
  }

  // Modern input text injection via Selection, Range, and InputEvent
  function insertTextToEditor(editor, text) {
    editor.focus();

    if (editor.tagName.toLowerCase() === 'textarea' || editor.tagName.toLowerCase() === 'input') {
      const prototype = editor instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
      if (nativeSetter) {
        nativeSetter.call(editor, text);
      } else {
        editor.value = text;
      }
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      // Contenteditable (ProseMirror, Quill, Lexical, etc.)
      const selection = window.getSelection();
      let inserted = false;
      if (selection) {
        try {
          selection.removeAllRanges();
          const range = document.createRange();
          range.selectNodeContents(editor);
          range.deleteContents();
          const textNode = document.createTextNode(text);
          range.insertNode(textNode);
          range.collapse(false);
          selection.addRange(range);
          inserted = true;
        } catch (e) {
          // fallback
        }
      }
      if (!inserted) {
        editor.innerText = text;
      }
      editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  // 1. Claude.ai Injector
  function injectClaude(payload) {
    const editor = document.querySelector('div[contenteditable="true"].ProseMirror') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('textarea');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    // Attach Screenshot if available
    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 2. ChatGPT Injector (chatgpt.com and chat.openai.com)
  function injectChatGPT(payload) {
    const editor = document.querySelector('#prompt-textarea') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('textarea');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 3. Gemini Injector
  function injectGemini(payload) {
    const editor = document.querySelector('rich-textarea .ql-editor') ||
                   document.querySelector('div[role="textbox"]') ||
                   document.querySelector('textarea');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 3b. Google AI Studio Injector (aistudio.google.com)
  function injectAIStudio(payload) {
    const editor = document.querySelector('ms-autosize-textarea textarea') ||
                   document.querySelector('textarea[aria-label*="Type something" i]') ||
                   document.querySelector('textarea[placeholder*="Start typing" i]') ||
                   document.querySelector('textarea[placeholder*="Type something" i]') ||
                   document.querySelector('textarea') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('div[role="textbox"]');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 4. Lovable Injector
  function injectLovable(payload) {
    const editor = document.querySelector('textarea') ||
                   document.querySelector('div[contenteditable="true"]');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 5. v0 by Vercel Injector (v0.dev)
  function injectV0(payload) {
    const editor = document.querySelector('textarea[placeholder*="Ask"]') ||
                   document.querySelector('textarea[placeholder*="Describe"]') ||
                   document.querySelector('textarea') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('div[role="textbox"]');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 6. Bolt.new Injector (bolt.new)
  function injectBolt(payload) {
    const editor = document.querySelector('textarea[placeholder*="How can Bolt help" i]') ||
                   document.querySelector('textarea[placeholder*="build" i]') ||
                   document.querySelector('textarea') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('div[role="textbox"]');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // 7. Manus.im Injector
  function injectManus(payload) {
    const editor = document.querySelector('textarea[placeholder*="Ask"]') ||
                   document.querySelector('textarea[placeholder*="task"]') ||
                   document.querySelector('textarea') ||
                   document.querySelector('div[contenteditable="true"]') ||
                   document.querySelector('div[role="textbox"]') ||
                   document.querySelector('input[type="text"]');
    if (!editor) return false;

    insertTextToEditor(editor, payload.prompt);

    if (payload.imageBase64) {
      attachImageToEditor(editor, payload.imageBase64, 'full-page-screenshot.png');
    }

    return true;
  }

  // Helper: converts base64 to File with standard image/png type
  function dataUrlToFile(dataUrl, filename) {
    try {
      const arr = dataUrl.split(',');
      const mimeMatch = arr[0].match(/:(.*?);/);
      let mime = mimeMatch ? mimeMatch[1] : 'image/png';
      if (mime.includes('webp')) mime = 'image/png';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return new File([u8arr], filename || 'ui-extract-full-page.png', { type: mime });
    } catch (err) {
      console.warn('[UIExtract AI] dataUrlToFile error:', err);
      return null;
    }
  }

  // Multi-Vector Auto-Attachment Engine
  function attachImageToEditor(targetEl, dataUrl, filename) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes(',')) return false;
    const file = dataUrlToFile(dataUrl, filename || 'ui-extract-full-page.png');
    if (!file) return false;

    let attached = false;

    // Vector 1: Direct File Input upload
    try {
      const fileInputs = Array.from(document.querySelectorAll('input[type="file"]'));
      if (fileInputs.length > 0) {
        fileInputs.sort((a, b) => {
          const aImg = (a.accept || '').toLowerCase().includes('image') || (a.accept || '').includes('*');
          const bImg = (b.accept || '').toLowerCase().includes('image') || (b.accept || '').includes('*');
          return (bImg ? 1 : 0) - (aImg ? 1 : 0);
        });
        for (const input of fileInputs) {
          const dt = new DataTransfer();
          dt.items.add(file);
          input.files = dt.files;
          input.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
          input.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
          attached = true;
          break;
        }
      }
    } catch (e) {
      console.warn('[UIExtract AI] Vector 1 file input error:', e);
    }

    // Vector 2: Trigger Attach / Upload button to instantiate hidden file input
    if (!attached) {
      try {
        const uploadBtnSelectors = [
          'button[aria-label*="Upload" i]',
          'button[aria-label*="Add file" i]',
          'button[aria-label*="Add content" i]',
          'button[aria-label*="Attach" i]',
          'button[aria-label*="Open image" i]',
          'button[data-testid*="file-upload" i]',
          'button[data-testid*="attach" i]',
          'button[mattooltip*="Upload" i]',
          'button[data-tooltip*="Upload" i]',
          'div[role="button"][aria-label*="Upload" i]',
          'div[role="button"][aria-label*="Add" i]'
        ];
        for (const sel of uploadBtnSelectors) {
          const btn = document.querySelector(sel);
          if (btn && btn.offsetParent !== null) {
            btn.click();
            setTimeout(() => {
              const laterInputs = Array.from(document.querySelectorAll('input[type="file"]'));
              if (laterInputs.length > 0) {
                const dt = new DataTransfer();
                dt.items.add(file);
                laterInputs[0].files = dt.files;
                laterInputs[0].dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
                laterInputs[0].dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
              }
            }, 120);
            attached = true;
            break;
          }
        }
      } catch (e) {
        console.warn('[UIExtract AI] Vector 2 button trigger error:', e);
      }
    }

    // Vector 3: Simulated HTML5 Drag and Drop sequence
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      const dropTargets = [
        targetEl,
        targetEl.closest('form'),
        targetEl.closest('rich-textarea'),
        targetEl.closest('.input-area-container'),
        targetEl.closest('fieldset'),
        document.querySelector('#prompt-textarea'),
        document.querySelector('rich-textarea'),
        document.querySelector('.ProseMirror')
      ].filter(Boolean);

      for (const el of dropTargets) {
        el.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
        el.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      }
    } catch (e) {
      console.warn('[UIExtract AI] Vector 3 drag-and-drop error:', e);
    }

    // Vector 4: Simulated ClipboardEvent paste
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      targetEl.dispatchEvent(pasteEvent);
    } catch (e) {
      console.warn('[UIExtract AI] Vector 4 paste error:', e);
    }

    return true;
  }

  // Floating Luxury "UIExtract AI Helper Dock"
  function mountHelperDock(payload) {
    if (document.getElementById('uiextract-ai-dock')) return;

    const dock = document.createElement('div');
    dock.id = 'uiextract-ai-dock';
    dock.style.cssText = `
      position: fixed !important;
      bottom: 24px !important;
      right: 24px !important;
      width: 280px !important;
      background: rgba(10, 10, 12, 0.96) !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      border-radius: 16px !important;
      padding: 14px !important;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(255, 255, 255, 0.06) !important;
      backdrop-filter: blur(16px) !important;
      -webkit-backdrop-filter: blur(16px) !important;
      z-index: 2147483646 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
      color: #ffffff !important;
      box-sizing: border-box !important;
      transition: transform 0.25s ease, opacity 0.25s ease !important;
    `;

    // Header with Title, Live Badge, and Controls
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      margin-bottom: 10px !important;
    `;

    const titleGroup = document.createElement('div');
    titleGroup.style.cssText = `
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
    `;
    titleGroup.innerHTML = `
      <span style="font-weight: 800; font-size: 12px; letter-spacing: -0.01em; color: #ffffff;">⚡ UIExtract AI</span>
      <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 6px #22c55e;"></span>
    `;

    const controls = document.createElement('div');
    controls.style.cssText = `
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
    `;

    const minBtn = document.createElement('button');
    minBtn.innerText = '–';
    minBtn.title = 'Minimize';
    minBtn.style.cssText = `
      background: none !important;
      border: none !important;
      color: #a1a1aa !important;
      cursor: pointer !important;
      font-size: 14px !important;
      padding: 0 4px !important;
      line-height: 1 !important;
    `;

    const closeBtn = document.createElement('button');
    closeBtn.innerText = '✕';
    closeBtn.title = 'Close Helper Dock';
    closeBtn.style.cssText = `
      background: none !important;
      border: none !important;
      color: #a1a1aa !important;
      cursor: pointer !important;
      font-size: 12px !important;
      padding: 0 4px !important;
      line-height: 1 !important;
    `;

    controls.appendChild(minBtn);
    controls.appendChild(closeBtn);
    header.appendChild(titleGroup);
    header.appendChild(controls);
    dock.appendChild(header);

    // Body Container (collapsible)
    const bodyContainer = document.createElement('div');
    bodyContainer.id = 'uiextract-dock-body';

    // Draggable Thumbnail Preview (if screenshot exists)
    if (payload.imageBase64) {
      const thumbWrapper = document.createElement('div');
      thumbWrapper.style.cssText = `
        position: relative !important;
        border-radius: 8px !important;
        overflow: hidden !important;
        border: 1px solid rgba(255, 255, 255, 0.18) !important;
        background: #000000 !important;
        height: 100px !important;
        margin-bottom: 10px !important;
        cursor: grab !important;
      `;

      const img = document.createElement('img');
      img.src = payload.imageBase64;
      img.draggable = true;
      img.alt = 'Full-page snapshot';
      img.title = 'Click and drag this snapshot directly into the AI chat input!';
      img.style.cssText = `
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        object-position: top !important;
        display: block !important;
        user-select: none !important;
        transition: transform 0.2s ease !important;
      `;

      img.addEventListener('dragstart', (e) => {
        const file = dataUrlToFile(payload.imageBase64, 'ui-extract-full-page.png');
        if (file) {
          try {
            e.dataTransfer.effectAllowed = 'copyMove';
            e.dataTransfer.setData('text/plain', payload.prompt);
            e.dataTransfer.items.add(file);
          } catch (err) {}
        }
      });

      const dragBadge = document.createElement('div');
      dragBadge.innerText = '✋ Drag image into chat';
      dragBadge.style.cssText = `
        position: absolute !important;
        bottom: 5px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        background: rgba(0, 0, 0, 0.75) !important;
        color: #ffffff !important;
        font-size: 10px !important;
        font-weight: 600 !important;
        padding: 2px 8px !important;
        border-radius: 9999px !important;
        pointer-events: none !important;
        white-space: nowrap !important;
        border: 1px solid rgba(255, 255, 255, 0.2) !important;
      `;

      thumbWrapper.appendChild(img);
      thumbWrapper.appendChild(dragBadge);
      bodyContainer.appendChild(thumbWrapper);
    }

    // Action Buttons Container
    const btnGroup = document.createElement('div');
    btnGroup.style.cssText = `
      display: flex !important;
      flex-direction: column !important;
      gap: 6px !important;
    `;

    // 1. Copy Image Button
    if (payload.imageBase64) {
      const copyImgBtn = document.createElement('button');
      copyImgBtn.innerHTML = '📋 Copy Image (Ctrl+V)';
      copyImgBtn.style.cssText = `
        width: 100% !important;
        background: #ffffff !important;
        color: #000000 !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 7px 10px !important;
        font-size: 11px !important;
        font-weight: 700 !important;
        cursor: pointer !important;
        transition: opacity 0.15s ease !important;
      `;
      copyImgBtn.addEventListener('click', async () => {
        const file = dataUrlToFile(payload.imageBase64, 'ui-extract-full-page.png');
        if (file && navigator.clipboard?.write) {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
            copyImgBtn.innerText = '✔ Image Copied! Press Ctrl+V';
            showSuccessToast('Screenshot image copied! Press Ctrl+V in chat.');
            setTimeout(() => { copyImgBtn.innerText = '📋 Copy Image (Ctrl+V)'; }, 2500);
          } catch (e) {
            showSuccessToast('Screenshot ready in preview thumbnail above');
          }
        }
      });
      btnGroup.appendChild(copyImgBtn);

      // 2. Download PNG Button
      const downloadBtn = document.createElement('button');
      downloadBtn.innerHTML = '💾 Save Screenshot PNG';
      downloadBtn.style.cssText = `
        width: 100% !important;
        background: rgba(255, 255, 255, 0.08) !important;
        color: #ffffff !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 8px !important;
        padding: 6px 10px !important;
        font-size: 11px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: background 0.15s ease !important;
      `;
      downloadBtn.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = payload.imageBase64;
        a.download = 'ui-extract-full-page.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showSuccessToast('Downloaded ui-extract-full-page.png');
      });
      btnGroup.appendChild(downloadBtn);
    }

    // 3. Copy Prompt Button
    const copyPromptBtn = document.createElement('button');
    copyPromptBtn.innerHTML = '📝 Copy Vision-First Prompt';
    copyPromptBtn.style.cssText = `
      width: 100% !important;
      background: rgba(255, 255, 255, 0.08) !important;
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      border-radius: 8px !important;
      padding: 6px 10px !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: background 0.15s ease !important;
    `;
    copyPromptBtn.addEventListener('click', async () => {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(payload.prompt);
          copyPromptBtn.innerText = '✔ Prompt Copied!';
          showSuccessToast('AI prompt copied to clipboard!');
          setTimeout(() => { copyPromptBtn.innerText = '📝 Copy Vision-First Prompt'; }, 2500);
        } catch (e) {}
      }
    });
    btnGroup.appendChild(copyPromptBtn);

    bodyContainer.appendChild(btnGroup);

    // Status Microcopy
    const statusText = document.createElement('div');
    statusText.id = 'uiextract-dock-status';
    statusText.innerText = '⚡ Auto-loading prompt & image...';
    statusText.style.cssText = `
      font-size: 10px !important;
      color: #a1a1aa !important;
      text-align: center !important;
      margin-top: 8px !important;
    `;
    bodyContainer.appendChild(statusText);

    dock.appendChild(bodyContainer);

    // Minimize / Expand logic
    let isMinimized = false;
    minBtn.addEventListener('click', () => {
      isMinimized = !isMinimized;
      if (isMinimized) {
        bodyContainer.style.display = 'none';
        dock.style.width = '160px';
        minBtn.innerText = '+';
        minBtn.title = 'Expand';
      } else {
        bodyContainer.style.display = 'block';
        dock.style.width = '280px';
        minBtn.innerText = '–';
        minBtn.title = 'Minimize';
      }
    });

    closeBtn.addEventListener('click', () => {
      dock.style.opacity = '0';
      dock.style.transform = 'translateY(10px)';
      setTimeout(() => dock.remove(), 250);
    });

    const mountEl = document.body || document.documentElement;
    if (mountEl) mountEl.appendChild(dock);
  }

  function updateDockStatus(text) {
    const el = document.getElementById('uiextract-dock-status');
    if (el) el.innerText = text;
  }

  // Floating Toast on AI page
  function showSuccessToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed !important;
      top: 24px !important;
      left: 50% !important;
      transform: translateX(-50%) translateY(-10px) !important;
      opacity: 0 !important;
      background: #09090b !important;
      border: 1px solid #ffffff !important;
      color: #ffffff !important;
      padding: 10px 22px !important;
      border-radius: 9999px !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif !important;
      font-size: 13px !important;
      font-weight: 700 !important;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(255, 255, 255, 0.2) !important;
      z-index: 2147483647 !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      pointer-events: none !important;
      transition: opacity 0.3s ease, transform 0.3s ease !important;
    `;
    toast.innerHTML = `<span>⚡</span> <span>${message}</span>`;
    const mountEl = document.body || document.documentElement;
    if (mountEl) mountEl.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
      toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(-10px)';
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }
})();
