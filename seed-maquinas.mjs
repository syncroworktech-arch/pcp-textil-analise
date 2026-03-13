import { createConnection } from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

async function seedMaquinas() {
  const connection = await createConnection(process.env.DATABASE_URL);
  
  try {
    console.log('Verificando máquinas existentes...');
    const [existentes] = await connection.execute('SELECT COUNT(*) as total FROM maquinas');
    
    if (existentes[0].total > 0) {
      console.log(`✓ Já existem ${existentes[0].total} máquinas cadastradas. Nada a fazer.`);
      return;
    }
    
    console.log('Cadastrando 16 teares...');
    
    // Buscar o primeiro usuário do sistema para associar as máquinas
    const [usuarios] = await connection.execute('SELECT id FROM users LIMIT 1');
    
    if (usuarios.length === 0) {
      console.log('⚠️  Nenhum usuário encontrado. Por favor, faça login primeiro para criar as máquinas.');
      return;
    }
    
    const userId = usuarios[0].id;
    console.log(`Usando userId: ${userId}`);
    
    for (let i = 1; i <= 16; i++) {
      await connection.execute(
        'INSERT INTO maquinas (userId, nome, descricao, ativa) VALUES (?, ?, ?, ?)',
        [userId, `Tear ${i}`, `Tear número ${i}`, true]
      );
      console.log(`✓ Tear ${i} cadastrado`);
    }
    
    console.log('\n✅ Seed concluído! 16 teares cadastrados com sucesso.');
    
  } catch (error) {
    console.error('❌ Erro ao executar seed:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

seedMaquinas()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
