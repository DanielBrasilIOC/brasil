(()=> {
  const $ = id => document.getElementById(id);
  const messages = $("messages");
  const question = $("question");
  let lastAnswer = "Estou em modo experimental e ainda não tenho conexão com uma IA generativa.";
  let recognition = null;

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

  function reply(q) {
    const s = q.toLowerCase();
    if (/olá|ola|bom dia|boa tarde|boa noite|oi\\b/.test(s))
      return "Olá! Sou o Zé SIAFI, nesta versão experimental gratuita. Posso explicar os recursos disponíveis e ajudar a organizar perguntas para estudo.";
    if (/voz|microfone|falar|áudio|audio/.test(s))
      return "A leitura em voz alta usa apenas uma voz marcada pelo navegador como local. O microfone só funciona se o navegador oferecer reconhecimento local no próprio aparelho; não usamos reconhecimento remoto.";
    if (/gratuit|custo|pago|api/.test(s))
      return "Esta versão não usa API paga nem serviço externo de IA. O chat funciona no próprio navegador. A hospedagem planejada é pelo GitHub Pages gratuito; ainda não há geração de respostas por IA.";
    if (/siafi|norma|lei|reten|ibs|cbs|empenho|orçamento|orcamento/.test(s))
      return "Esse tema exige consulta à documentação oficial e à base normativa atualizada. Esta versão ainda não tem mecanismo de pesquisa nem base documental conectada; não vou inventar uma resposta.";
    if (/dashboard|painel|integra/.test(s))
      return "O laboratório é independente e não está conectado ao Painel Financeiro e Orçamentário IOC. Nenhum dado ou rotina do dashboard é acessado por esta demonstração.";
    return "Recebi sua pergunta. Nesta etapa, o laboratório funciona como demonstração local de interface e voz, não como IA generativa.";
  }

  function send() {
    const q = question.value.trim();
    if (!q) return;
    add(q, "user");
    question.value = "";
    lastAnswer = reply(q);
    add(lastAnswer, "ze");
  }

  $("send").addEventListener("click", send);
  question.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });
  $("clear").addEventListener("click", () => {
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
})();