// ==================== CONFIG & DATABASE ====================
    const apiKey = ""; 

    let userDatabase = [
      { id: 'student_1', username: 'pelajar', password: '123', name: 'Ahmad Hasan', email: 'ahmad@sekolah.edu.my', role: 'student' },
      { id: 'teacher_1', username: 'guru', password: '123', name: 'Ustazah Fatimah', email: 'fatimah@sekolah.edu.my', role: 'teacher' }
    ];

    const surahData = [
      { id: 1, name: 'Al-Fatihah', arabic: 'الفاتحة' },
      { id: 112, name: 'Al-Ikhlas', arabic: 'الإخلاص' },
      { id: 113, name: 'Al-Falaq', arabic: 'الفلق' },
      { id: 114, name: 'An-Nas', arabic: 'الناس' }
    ];

    let submissions = [
      { id: 1, studentId: 'student_1', surahName: 'Al-Fatihah', status: 'Lulus', submittedAt: new Date().toISOString(), comment: 'Bacaan mantap, tajwid tepat.' },
      { id: 2, studentId: 'student_1', surahName: 'Al-Ikhlas', status: 'pending', submittedAt: new Date().toISOString(), comment: '' }
    ];

    let currentUser = null;
    let isRecording = false;
    let mediaRecorder = null;
    let audioChunks = [];

    // ==================== GEMINI API ====================
    async function callGemini(prompt, systemPrompt = "") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined })
        });
        const result = await response.json();
        return result.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, ralat sistem.";
      } catch (e) { return "Ralat sambungan AI."; }
    }

    // ==================== AUTH ACTIONS ====================
    function showView(view) {
      document.getElementById('login-card').classList.add('hidden');
      document.getElementById('register-card').classList.add('hidden');
      document.getElementById('forgot-card').classList.add('hidden');
      document.getElementById(`${view}-card`).classList.remove('hidden');
    }

    function handleLogin() {
      const u = document.getElementById('login-username').value.trim().toLowerCase();
      const p = document.getElementById('login-password').value;
      const user = userDatabase.find(x => x.username === u && x.password === p);
      if (user) {
        currentUser = user;
        document.getElementById('auth-container').classList.add('hidden');
        if (user.role === 'student') {
          document.getElementById('student-dashboard').classList.remove('hidden');
          document.getElementById('student-name-display').textContent = user.name.split(' ')[0];
          updateStudentDashboard();
        } else {
          document.getElementById('teacher-dashboard').classList.remove('hidden');
          updateTeacherDashboard();
        }
      } else {
        const err = document.getElementById('login-error');
        err.textContent = "Nama pengguna atau kata laluan salah.";
        err.classList.remove('hidden');
      }
    }

    function handleLogout() { location.reload(); }

    function switchTab(id) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('nav-tab-active'));
      document.getElementById(`tab-${id}`).classList.remove('hidden');
      document.getElementById(`nav-${id}`).classList.add('nav-tab-active');
    }

    // ==================== STUDENT LOGIC ====================
    function updateStudentDashboard() {
      const my = submissions.filter(s => s.studentId === currentUser.id);
      document.getElementById('stat-learned').textContent = my.length;
      document.getElementById('stat-lulus').textContent = my.filter(s => s.status === 'Lulus').length;
      document.getElementById('stat-pending').textContent = my.filter(s => s.status === 'pending').length;
      
      const list = document.getElementById('surah-list');
      list.innerHTML = surahData.map(s => `
        <div class="bg-white p-6 rounded-[2rem] border border-emerald-50 shadow-sm flex justify-between items-center card-hover">
          <div><h4 class="font-bold text-gray-800">${s.name}</h4><p class="text-xs text-emerald-600 font-arabic">${s.arabic}</p></div>
          <span class="text-[9px] font-bold text-gray-300 uppercase tracking-widest">Tersedia</span>
        </div>`).join('');

      // Update Performance Tab
      const perfList = document.getElementById('student-performance-list');
      perfList.innerHTML = my.length ? my.slice().reverse().map(s => `
        <div class="p-5 rounded-3xl border border-gray-100 flex flex-col gap-3 ${s.status === 'Lulus' ? 'status-lulus' : s.status === 'pending' ? 'status-pending' : 'status-ulang'}">
          <div class="flex justify-between items-center">
            <h5 class="font-bold text-lg">Surah ${s.surahName}</h5>
            <span class="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white shadow-sm">${s.status}</span>
          </div>
          <div class="text-xs opacity-70">${new Date(s.submittedAt).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          ${s.comment ? `<div class="bg-white/50 p-3 rounded-xl text-sm italic font-medium">💬 Ustazah: ${s.comment}</div>` : ''}
        </div>`).join('') : '<p class="text-gray-400 italic text-center py-10">Tiada rekod prestasi setakat ini.</p>';
    }

    async function sendAiMessage() {
      const input = document.getElementById('ai-chat-input');
      const box = document.getElementById('ai-chat-box');
      const text = input.value.trim();
      if (!text) return;
      box.innerHTML += `<div class="chat-bubble-user p-4 text-sm max-w-[85%] self-end ml-auto shadow-md">${text}</div>`;
      input.value = ""; box.scrollTop = box.scrollHeight;
      const aiId = "ai-" + Date.now();
      box.innerHTML += `<div id="${aiId}" class="chat-bubble-ai p-4 text-sm max-w-[85%] animate-pulse">Nur AI sedang menulis...</div>`;
      const res = await callGemini(text, "Anda adalah Nur AI, pembimbing Al-Quran yang mesra kanak-kanak. Jawab dalam Bahasa Melayu yang ringkas.");
      document.getElementById(aiId).textContent = res;
      document.getElementById(aiId).classList.remove('animate-pulse');
      box.scrollTop = box.scrollHeight;
    }

    async function generateAiTips() {
      const id = document.getElementById('hafazan-surah-select').value;
      const s = surahData.find(x => x.id == id);
      const btn = document.getElementById('generate-tips-btn');
      btn.disabled = true; btn.textContent = "✨ Menjana Tips AI...";
      const res = await callGemini(`Beri 3 tips memori pendek Bahasa Melayu untuk hafaz Surah ${s.name}.`);
      document.getElementById('ai-tips-content').textContent = res;
      document.getElementById('ai-tips-container').classList.remove('hidden');
      btn.classList.add('hidden'); btn.disabled = false;
    }

    // ==================== TEACHER LOGIC ====================
    function switchTeacherTab(id) {
      document.querySelectorAll('.teacher-tab-content').forEach(el => el.classList.add('hidden'));
      document.querySelectorAll('.teacher-nav-item').forEach(el => el.classList.remove('teacher-nav-active'));
      document.getElementById(`t-tab-${id}`).classList.remove('hidden');
      document.getElementById(`tnav-${id}`).classList.add('teacher-nav-active');
      updateTeacherDashboard();
    }

    function updateTeacherDashboard() {
      const pnd = submissions.filter(s => s.status === 'pending');
      const lls = submissions.filter(s => s.status === 'Lulus');
      document.getElementById('t-pending-banner-count').textContent = pnd.length;
      document.getElementById('t-stat-students').textContent = userDatabase.filter(u => u.role === 'student').length;
      document.getElementById('t-stat-pending').textContent = pnd.length;
      document.getElementById('t-stat-reviewed').textContent = submissions.length - pnd.length;
      document.getElementById('t-stat-rate').textContent = (submissions.length ? Math.round((lls.length/submissions.length)*100) : 0) + '%';
      
      const reviewList = document.getElementById('t-full-review-list');
      reviewList.innerHTML = pnd.length ? pnd.map(s => `
        <div class="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-6 animate-slide-in">
          <div class="text-left flex-1"><h4 class="font-bold text-xl">${userDatabase.find(u => u.id == s.studentId).name}</h4><p class="text-emerald-600 font-bold uppercase text-xs">Surah ${s.surahName}</p></div>
          <div class="flex gap-3">
            <button onclick="finalizeReview(${s.id}, 'Lulus')" class="px-6 py-3 bg-green-500 text-white rounded-2xl font-bold shadow-md hover:bg-green-600 transition">Lulus ✅</button>
            <button onclick="finalizeReview(${s.id}, 'Ulang')" class="px-6 py-3 bg-amber-500 text-white rounded-2xl font-bold shadow-md hover:bg-amber-600 transition">Ulang 🔄</button>
          </div>
        </div>`).join('') : '<p class="text-center text-gray-400 py-20 italic">Tiada hafazan untuk disemak</p>';
    }

    function finalizeReview(id, status) {
       const idx = submissions.findIndex(s => s.id === id);
       submissions[idx].status = status;
       submissions[idx].comment = status === 'Lulus' ? 'Tahniah, teruskan usaha!' : 'Cuma perlu baiki makhraj sedikit sahaja lagi.';
       updateTeacherDashboard();
    }

    // ==================== UTILS ====================
    function togglePass(id) { const p = document.getElementById(id); p.type = p.type === 'password' ? 'text' : 'password'; }
    function resetAiTips() { document.getElementById('ai-tips-container').classList.add('hidden'); document.getElementById('generate-tips-btn').classList.toggle('hidden', !document.getElementById('hafazan-surah-select').value); }

    async function toggleRecording() {
      const s = document.getElementById('recording-status');
      const b = document.getElementById('record-btn');
      if (!isRecording) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaRecorder = new MediaRecorder(stream);
          audioChunks = [];
          mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
          mediaRecorder.onstop = () => {
            document.getElementById('preview-audio').src = URL.createObjectURL(new Blob(audioChunks, { type: 'audio/webm' }));
            document.getElementById('audio-preview-container').classList.remove('hidden');
            stream.getTracks().forEach(t => t.stop());
          };
          mediaRecorder.start();
          isRecording = true;
          s.innerHTML = '<span class="text-red-500 font-bold animate-pulse">● SEDANG MERAKAM...</span>';
          b.textContent = "⬛ Berhenti Rakam";
        } catch (e) { alert("Izin mikrofon diperlukan."); }
      } else {
        mediaRecorder.stop(); isRecording = false;
        s.textContent = "Rakaman Selesai ✅"; b.textContent = "🔴 Rakam Semula";
      }
    }

    function submitHafazan() {
      const id = document.getElementById('hafazan-surah-select').value;
      if (!id) return;
      submissions.push({ id: Date.now(), studentId: currentUser.id, surahName: surahData.find(s => s.id == id).name, status: 'pending', submittedAt: new Date().toISOString(), comment: '' });
      document.getElementById('audio-preview-container').classList.add('hidden');
      document.getElementById('hafazan-surah-select').value = "";
      updateStudentDashboard(); switchTab('home');
      alert("Hafazan dihantar ke Ustazah!");
    }

    window.onload = () => {
      setTimeout(() => document.getElementById('loading-screen').classList.add('hidden'), 1000);
      const sel = document.getElementById('hafazan-surah-select');
      surahData.forEach(s => sel.innerHTML += `<option value="${s.id}">${s.name}</option>`);
    };