# Backend local do Zé SIAFI

Servidor HTTP em Node.js nativo (sem pacotes externos) que serve a interface e encaminha somente as mensagens para o Ollama local.

## Rodar

```bash
ollama pull qwen3:4b
node server.mjs
```

Abra http://127.0.0.1:3000.

Ollama precisa estar disponível em 127.0.0.1:11434. O servidor escuta em 127.0.0.1 por padrão. Não altere ZE_HOST para 0.0.0.0 nem exponha a porta do Ollama em rede pública.

A aplicação fornece:
- GET /api/health
- POST /api/chat

Sem autenticação própria: destina-se a teste local/ambiente protegido. Implantação institucional exige proxy HTTPS e autenticação SSO/VPN aprovados pela IOC, além de firewall e análise de segurança. Limite simples de 20 requisições por minuto/IP; não é controle suficiente para produção.
