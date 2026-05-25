/* ── Text-to-Voice — app.js ────────────────────────────────── */

(function () {
  "use strict";

  // ── DOM refs ──────────────────────────────────────────────
  const textInput  = document.getElementById("textInput");
  const voiceSelect = document.getElementById("voiceSelect");
  const speakBtn   = document.getElementById("speakBtn");
  const btnLabel   = speakBtn.querySelector(".btn-label");
  const statusMsg  = document.getElementById("statusMsg");

  // ── State ─────────────────────────────────────────────────
  let voices = [];
  let isSpeaking = false;

  // ── Check browser support ─────────────────────────────────
  if (!("speechSynthesis" in window)) {
    setStatus("Sizning brauzeringiz Text-to-Speech-ni qo'llab-quvvatlamaydi.", true);
    speakBtn.disabled = true;
    return;
  }

  const synth = window.speechSynthesis;

  // ── Load voices ───────────────────────────────────────────
  function loadVoices() {
    voices = synth.getVoices();
    if (!voices.length) return;

    const current = voiceSelect.value;
    voiceSelect.innerHTML = "";

    voices.forEach((voice, i) => {
      const opt = document.createElement("option");
      opt.value = i;
      // Replicate the "Google español (es-ES)" style label
      opt.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.appendChild(opt);
    });

    // Try to restore previous selection or pick a sensible default
    if (current !== "") {
      voiceSelect.value = current;
    } else {
      // Prefer Uzbek, then Russian, then first available
      const preferred = voices.findIndex(v =>
        v.lang.startsWith("uz") || v.lang.startsWith("ru") || v.lang.startsWith("en")
      );
      voiceSelect.value = preferred >= 0 ? preferred : 0;
    }
  }

  // Voices may load asynchronously
  loadVoices();
  if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = loadVoices;
  }

  // ── Speak / Stop ──────────────────────────────────────────
  function speak() {
    const text = textInput.value.trim();

    if (!text) {
      setStatus("Iltimos, avval matn kiriting.", true);
      shakeTextarea();
      return;
    }

    if (synth.speaking) {
      synth.cancel();
      setSpeakingState(false);
      setStatus("To'xtatildi.");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const selectedIndex = parseInt(voiceSelect.value, 10);

    if (voices.length && !isNaN(selectedIndex)) {
      utterance.voice = voices[selectedIndex];
      utterance.lang  = voices[selectedIndex].lang;
    }

    utterance.rate   = 1;
    utterance.pitch  = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setSpeakingState(true);
      setStatus("Ovoz chiqarilmoqda…");
    };

    utterance.onend = () => {
      setSpeakingState(false);
      setStatus("Tugadi ✓");
    };

    utterance.onerror = (e) => {
      setSpeakingState(false);
      // "interrupted" fires when the user intentionally cancels — not an error
      if (e.error === "interrupted" || e.error === "canceled") return;
      setStatus(`Xato: ${e.error}`, true);
    };

    synth.speak(utterance);
  }

  // ── UI helpers ────────────────────────────────────────────
  function setSpeakingState(active) {
    isSpeaking = active;
    speakBtn.classList.toggle("speaking", active);
    btnLabel.textContent = active ? "To'xtatish" : "Ovoz chiqarish";
  }

  function setStatus(msg, isError = false) {
    statusMsg.textContent = msg;
    statusMsg.classList.toggle("error", isError);
  }

  function shakeTextarea() {
    textInput.classList.remove("shake");
    // Force reflow to restart animation
    void textInput.offsetWidth;
    textInput.classList.add("shake");
  }

  // ── Event listeners ───────────────────────────────────────
  speakBtn.addEventListener("click", speak);

  textInput.addEventListener("input", () => {
    if (statusMsg.textContent) setStatus("");
    statusMsg.classList.remove("error");
  });

  // Allow Ctrl+Enter to trigger speak
  textInput.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      speak();
    }
  });

  // ── Inject shake keyframe dynamically ─────────────────────
  const shakeStyle = document.createElement("style");
  shakeStyle.textContent = `
    @keyframes shake {
      0%,100% { transform: translateX(0); }
      20%      { transform: translateX(-6px); }
      40%      { transform: translateX(6px); }
      60%      { transform: translateX(-4px); }
      80%      { transform: translateX(4px); }
    }
    .text-input.shake {
      animation: shake 0.4s ease;
    }
  `;
  document.head.appendChild(shakeStyle);

})();