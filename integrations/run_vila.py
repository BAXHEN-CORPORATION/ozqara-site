"""Start the independent validation console, never the production deployment."""
import argparse,signal,sys,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'vila'))
from app import App,Handler,ExclusiveServer

parser=argparse.ArgumentParser();parser.add_argument('--root',required=True);parser.add_argument('--port',type=int,default=3102);args=parser.parse_args()
app=App(Path(args.root).resolve(),{})
server=ExclusiveServer(('127.0.0.1',args.port),Handler);server.app=app
import secrets
server.token=secrets.token_hex(32)
thread=threading.Thread(target=app.loop,daemon=True);thread.start()
signal.signal(signal.SIGTERM,lambda *_:threading.Thread(target=server.shutdown,daemon=True).start())
print('Vila de validação local: http://127.0.0.1:'+str(args.port),flush=True)
try:server.serve_forever()
finally:app.stop.set();thread.join(timeout=15);server.server_close()
