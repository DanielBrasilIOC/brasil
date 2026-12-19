(()=> {
  const $ = id => document.getElementById(id);
  const messages = $("messages");
  const question = $("question");
  const sendButton = $("send");
  const history = [];
  let lastAnswer = "O motor local ainda não está conectado.";
  let recognition = null;
  let busy = false;

  function add(text, who) {
    const box = document.createElement("div");
    box.className = "bubble " + who;
    const label = document.createElement("strong");
    label.textContent = who === "user" ? "Você" : "Zé";
    const p = document.createElement("p");
    p.textContent = text;
    box.append(label, p);
    messages.append(box);
    messages.scrollTop = messages.scrollHeight;
  }

  async function checkHealth() {
    const status = document.querySelector(".status");
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      const data = await response.json();
      status.innerHTML = response.ok && data.ok
        ? '<i></i> IA local conectada'
        : '<i></i> Motor local indisponível';
      $("voiceState").textContent = response.ok
        ? "Modelo local: " + data.model + ". As mensagens são processadas no servidor configurado."
        : "Esta página precisa do servidor local Zé SIAFI para gerar respostas.";
    } catch {
      status.innerHTML = '<i></i> Servidor de IA não conectado';
      $("voiceState").textContent = "A hospedagem estática do GitHub Pages não executa o modelo. Abra o endereço do servidor local autorizado.";
    }
  }

  async function send() {
    const q = question.value.trim();
    if (!q || busy) return;
    add(q, "user");
    question.value = "";
    history.push({ role: "user", content: q });
    busy = true;
    sendButton.disabled = true;
    sendButton.textContent = "Pensando…";
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao consultar o modelo local.");
      lastAnswer = data.answer;
      history.push({ role: "assistant", content: lastAnswer });
      add(lastAnswer, "ze");
    } catch (error) {
      const message = error.message.includes("Failed to fetch")
        ? "Não há conexão com o servidor de IA local. Esta página estática não consegue gerar respostas sozinha."
        : error.message;
      lastAnswer = message;
      add(message, "ze");
    } finally {
      busy = false;
      sendButton.disabled = false;
      sendButton.textContent = "Enviar";
    }
  }

  sendButton.addEventListener("click", send);
  question.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $("clear").addEventListener("click", () => {
    history.length = 0;
    messages.replaceChildren();
    lastAnswer = "Conversa limpa. Estou pronto para um novo teste.";
    add(lastAnswer, "ze");
  });

  $("speak").addEventListener("click", () => {
    if (!("speechSynthesis" in window)) {
      $("voiceState").textContent = "Síntese de voz não disponível neste navegador.";
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const localVoice = voices.find(v => v.lang.toLowerCase() === "pt-br" && v.localService === true)
      || voices.find(v => v.lang.toLowerCase().startsWith("pt") && v.localService === true);
    if (!localVoice) {
      $("voiceState").textContent = "Nenhuma voz portuguesa local instalada. Instale uma voz no aparelho; nenhuma voz remota será usada.";
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(lastAnswer);
    utterance.lang = localVoice.lang;
    utterance.voice = localVoice;
    window.speechSynthesis.speak(utterance);
    $("voiceState").textContent = "Leitura usando voz local do aparelho.";
  });

  $("mic").addEventListener("click", async () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || typeof SR.available !== "function") {
      $("voiceState").textContent = "Este navegador não oferece reconhecimento de voz local verificável. Digite sua pergunta.";
      return;
    }
    try {
      const availability = await SR.available({ langs: ["pt-BR"], processLocally: true });
      if (availability !== "available") {
        $("voiceState").textContent = "Reconhecimento local em português não está disponível neste aparelho. Não usaremos reconhecimento remoto.";
        return;
      }
      recognition = new SR();
      if (!("processLocally" in recognition)) {
        recognition = null;
        $("voiceState").textContent = "O navegador não confirma processamento local. Microfone desativado para proteger sua privacidade.";
        return;
      }
      recognition.lang = "pt-BR";
      recognition.processLocally = true;
      recognition.interimResults = false;
      recognition.onresult = e => {
        question.value = e.results[0][0].transcript;
        question.focus();
        $("voiceState").textContent = "Voz reconhecida localmente. Revise o texto antes de enviar.";
      };
      recognition.onerror = () => {
        $("voiceState").textContent = "Falha no reconhecimento local. Você pode digitar sua pergunta.";
      };
      recognition.onend = () => { recognition = null; };
      $("voiceState").textContent = "Reconhecimento local ativo. Fale agora.";
      recognition.start();
    } catch (_) {
      recognition = null;
      $("voiceState").textContent = "Não foi possível iniciar o reconhecimento local. Nenhum serviço remoto será acionado.";
    }
  });

  checkHealth();
})();
