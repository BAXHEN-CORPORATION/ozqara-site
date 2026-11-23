import { spawn } from 'node:child_process';
import path from 'node:path';
export function vila<T>(root: string, action: string, data: Record<string, unknown>): Promise<T> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.env.OZQARA_PYTHON || 'python',
      ['-X', 'utf8', path.resolve('integrations/vila_bridge.py')],
      { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }
    );
    let output = '';
    let errors = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('A Vila não respondeu a tempo. A operação permanece pendente.'));
    }, 30000);
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
      if (output.length > 8_000_000) child.kill();
    });
    child.stderr.on('data', (chunk: Buffer) => {
      errors += chunk.toString('utf8').slice(0, 2000);
    });
    child.on('error', () => {
      clearTimeout(timer);
      reject(new Error('Python indisponível para a integração local com a Vila.'));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      try {
        const result = JSON.parse(output) as T & { error?: string };
        if (code !== 0)
          reject(new Error(result.error || 'A integração com a Vila não foi concluída.'));
        else resolve(result);
      } catch {
        reject(
          new Error(`Resposta inválida da Vila${errors ? '; conferir dependências Python.' : '.'}`)
        );
      }
    });
    child.stdin.end(JSON.stringify({ root: path.join(root, 'vila'), action, data }));
  });
}
