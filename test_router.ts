import { appRouter } from './server/routers';

async function run() {
  const caller = appRouter.createCaller({ user: { id: 1 }, req: null, res: null } as any);
  try {
      const res = await caller.montagens.listarTodas();
      console.log('Success, rows:', res.length);
  } catch(e) {
      console.error('Error calling listarTodas:', e);
  }
}
run().catch(console.error);
