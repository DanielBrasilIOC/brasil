#!/usr/bin/env bash
set -euo pipefail

echo "=== Diagnóstico local de capacidade — Zé SIAFI ==="
echo "Nenhum dado é enviado pela rede; este script apenas exibe informações locais."
echo
if [ -r /etc/os-release ]; then
  . /etc/os-release
  echo "Sistema: ${PRETTY_NAME:-Linux}"
fi
echo
echo "-- CPU --"
if command -v lscpu >/dev/null 2>&1; then
  lscpu | grep -E '^(Architecture|CPU\(s\)|Model name|Thread|Core|Socket|NUMA node\(s\))' || true
else
  grep -m1 'model name' /proc/cpuinfo || true
fi
echo
echo "-- Memória --"
free -h 2>/dev/null || grep -E 'MemTotal|MemAvailable|SwapTotal|SwapFree' /proc/meminfo
echo
echo "-- Armazenamento --"
df -h /
echo
echo "-- GPU NVIDIA (se houver) --"
if command -v nvidia-smi >/dev/null 2>&1; then
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader || true
else
  echo "nvidia-smi não encontrado; pode não haver GPU NVIDIA ou driver instalado."
fi
echo
echo "-- Versões disponíveis --"
command -v node >/dev/null 2>&1 && node --version || echo "Node.js não instalado"
command -v ollama >/dev/null 2>&1 && ollama --version || echo "Ollama não instalado"
echo
echo "=== Fim do diagnóstico ==="
