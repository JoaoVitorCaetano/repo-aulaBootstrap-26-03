/**
 * db.js
 * Implementação de banco de dados local no navegador utilizando IndexedDB.
 * Permite persistir dados estruturados de forma assíncrona e sem dependências externas.
 */

const DB_NAME = 'ClinicaMedicaDB';
const DB_VERSION = 1;

// Massa de dados inicial (Seed Data)
const INITIAL_PATIENTS = [
  { id: 1, nome: 'Ana Silva', cpf: '123.456.789-00', dataNascimento: '1990-05-15', telefone: '(11) 98765-4321', email: 'ana.silva@exemplo.com', senha: 'senha123' },
  { id: 2, nome: 'Bruno Santos', cpf: '987.654.321-11', dataNascimento: '1985-08-20', telefone: '(11) 91234-5678', email: 'bruno.santos@exemplo.com', senha: 'senha123' },
  { id: 3, nome: 'Carlos Lima', cpf: '456.789.123-22', dataNascimento: '1995-12-10', telefone: '(11) 97777-8888', email: 'carlos.lima@exemplo.com', senha: 'senha123' }
];

const INITIAL_DOCTORS = [
  { id: 1, nome: 'Dr. Roberto Castro', especialidade: 'Clínico Geral', crm: 'CRM/DF 12345' },
  { id: 2, nome: 'Dra. Heloísa Ramos', especialidade: 'Pediatra', crm: 'CRM/DF 67890' },
  { id: 3, nome: 'Dr. Marcos Souza', especialidade: 'Cardiologista', crm: 'CRM/DF 54321' }
];

const INITIAL_APPOINTMENTS = [
  { id: 1, pacienteId: 1, medicoId: 1, dataHora: '2026-06-18T08:30', status: 'Agendada', observacoes: 'Paciente reclama de dor de cabeça recorrente.' },
  { id: 2, pacienteId: 2, medicoId: 2, dataHora: '2026-06-18T09:15', status: 'Agendada', observacoes: 'Consulta de rotina mensal.' },
  { id: 3, pacienteId: 3, medicoId: 3, dataHora: '2026-06-17T15:30', status: 'Realizada', observacoes: 'Retorno para acompanhamento cardiológico.' },
  { id: 4, pacienteId: 1, medicoId: 2, dataHora: '2026-06-16T10:00', status: 'Cancelada', observacoes: 'Cancelado pelo paciente.' }
];

/**
 * Inicializa o banco de dados IndexedDB e popula com seed data se estiver vazio.
 */
export function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Erro ao abrir IndexedDB:', event.target.error);
      reject(event.target.error);
    };

    request.onsuccess = async (event) => {
      const db = event.target.result;
      console.log('IndexedDB aberto com sucesso!');
      
      // Injeta massa de dados se as tabelas estiverem vazias
      await seedStoreIfEmpty(db, 'pacientes', INITIAL_PATIENTS);
      await seedStoreIfEmpty(db, 'medicos', INITIAL_DOCTORS);
      await seedStoreIfEmpty(db, 'consultas', INITIAL_APPOINTMENTS);

      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('pacientes')) {
        db.createObjectStore('pacientes', { keyPath: 'id', autoIncrement: true });
      }

      if (!db.objectStoreNames.contains('medicos')) {
        db.createObjectStore('medicos', { keyPath: 'id', autoIncrement: true });
      }

      if (!db.objectStoreNames.contains('consultas')) {
        db.createObjectStore('consultas', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

/**
 * Auxiliar para injetar dados iniciais de forma transacional.
 */
function seedStoreIfEmpty(db, storeName, initialData) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const countRequest = store.count();

    countRequest.onsuccess = () => {
      if (countRequest.result === 0) {
        initialData.forEach((item) => {
          store.add(item);
        });
        console.log(`Massa de dados inicial inserida em: ${storeName}`);
      }
      resolve();
    };

    countRequest.onerror = () => {
      reject(countRequest.error);
    };
  });
}

// =========================================================================
// OPERAÇÕES GENÉRICAS DO BANCO DE DADOS (CRUD)
// =========================================================================

/**
 * Busca todos os registros de uma determinada store.
 */
export function getAll(storeName) {
  return new Promise((resolve, reject) => {
    initDB().then((db) => {
      const transaction = db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    }).catch(reject);
  });
}

/**
 * Adiciona um novo registro na store.
 */
export function addRecord(storeName, record) {
  return new Promise((resolve, reject) => {
    initDB().then((db) => {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(record);

      request.onsuccess = () => {
        resolve(request.result); // Retorna o ID gerado
      };

      request.onerror = () => {
        reject(request.error);
      };
    }).catch(reject);
  });
}

/**
 * Atualiza um registro existente na store.
 */
export function updateRecord(storeName, record) {
  return new Promise((resolve, reject) => {
    initDB().then((db) => {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(record);

      request.onsuccess = () => {
        resolve(record);
      };

      request.onerror = () => {
        reject(request.error);
      };
    }).catch(reject);
  });
}

/**
 * Exclui um registro da store a partir do ID (keyPath).
 */
export function deleteRecord(storeName, id) {
  return new Promise((resolve, reject) => {
    initDB().then((db) => {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve(id);
      };

      request.onerror = () => {
        reject(request.error);
      };
    }).catch(reject);
  });
}
