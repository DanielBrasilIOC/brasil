# Zé SIAFI — Laboratório com IA local

Esta versão separa a interface web do motor generativo. A hospedagem estática do GitHub Pages, sozinha, não executa modelos de IA.

## Arquitetura gratuita em software

- Interface: HTML, CSS e JavaScript sem bibliotecas pagas.
- Servidor: Node.js nativo, sem dependências npm.
- Motor: Ollama executando localmente.
- Modelo inicial proposto: `qwen3:4b`, derivado do Qwen3-4B (licença Apache 2.0).
- Comunicação: navegador → servidor Node no mesmo domínio → Ollama em `127.0.0.1:11434`.
- Sem chave de API, chamadas a serviços comerciais, telemetria ou dependência de nuvem de IA.

O modelo local **não é o GPT-6** e não reproduz exatamente esta conversa. É um modelo aberto independente, orientado por instruções de sistema do Zé SIAFI.

## Requisitos e limitações

A instalação de software e o modelo não têm cobrança de API/licença para este uso conforme as licenças e condições verificadas, mas a infraestrutura física não é literalmente sem custo: CPU/GPU, RAM, armazenamento, energia, rede, operação e suporte são recursos institucionais. É necessário validar a capacidade do servidor KVM antes de escolher o modelo. Qwen3-4B tem 4 bilhões de parâmetros; o tamanho do arquivo quantizado não equivale à memória total necessária durante a inferência.

O GitHub Pages continua sendo uma cópia estática e não pode hospedar o processo Node/Ollama. Para IA generativa, o mesmo conteúdo precisa ser servido pelo servidor local (ou por um proxy institucional autorizado) em HTTPS. Não publique Ollama diretamente na internet.

## Teste local de desenvolvimento

Pré-requisitos: Linux, Node.js 20+ e Ollama instalado.

1. Instale o Ollama pela documentação oficial: https://docs.ollama.com/quickstart
2. Baixe o modelo uma vez: `ollama pull qwen3:4b`
3. Mantenha Ollama ativo em localhost.
4. Inicie o servidor:

```bash
cd laboratorio-ze-siafi/backend
node server.mjs
```

5. Abra `http://127.0.0.1:3000`.

Variáveis opcionais:
- `ZE_HOST` (padrão `127.0.0.1`; manter localhost durante testes)
- `ZE_PORT` (padrão `3000`)
- `OLLAMA_URL` (padrão `http://127.0.0.1:11434`)
- `OLLAMA_MODEL` (padrão `qwen3:4b`)

## Implantação institucional

Antes de qualquer implantação no IOC:
1. Obter autorização formal da área responsável pela infraestrutura e segurança.
2. Levantar CPU, RAM, GPU/VRAM, armazenamento, sistema operacional, virtualização, rede e disponibilidade.
3. Validar a licença do modelo escolhido e testar desempenho com carga realista e dados fictícios.
4. Publicar apenas atrás de HTTPS e autenticação institucional (VPN/SSO/proxy corporativo); restringir o serviço ao ambiente autorizado.
5. Manter Ollama ligado somente em loopback; nunca expor a porta 11434 diretamente.
6. Definir logs mínimos, retenção, backups, atualizações e resposta a incidentes.
7. Fazer avaliação LGPD e de segurança antes de permitir qualquer dado institucional.

O servidor de aplicação tem limite básico de tamanho e frequência por IP, mas isso **não substitui** autenticação institucional, firewall, proxy HTTPS, monitoramento ou avaliação de segurança. O servidor padrão escuta somente em 127.0.0.1.

## Segurança e escopo

- O prompt do sistema instrui o modelo a não inventar normas e a admitir incerteza.
- O modelo não consulta automaticamente legislação atualizada nem sistemas do IOC.
- Não enviar credenciais, dados pessoais sensíveis ou documentos sigilosos.
- Nenhuma ação é executada no SIAFI ou no dashboard.
- Voz usa somente recursos locais confirmados pelo navegador.
- O histórico da conversa fica na memória da aba e é apagado ao limpar/fechar a página.

## Fontes oficiais

- Ollama Quickstart e API local: https://docs.ollama.com/quickstart e https://docs.ollama.com/api
- Modelo Qwen3-4B e licença Apache 2.0: https://huggingface.co/Qwen/Qwen3-4B
