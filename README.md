# 🏥 Clínica CEUB Saúde - Sistema de Gestão de Clínica Médica

Este é um sistema moderno e responsivo de administração de clínica médica desenvolvido em **React** com **Vite**. O painel de controle foi projetado para auxiliar atendentes e administradores a gerenciar prontuários de pacientes e agendamentos de consultas com alta performance.

A aplicação conta com uma infraestrutura de **banco de dados local assíncrono (IndexedDB)** rodando nativamente no navegador, eliminando qualquer necessidade de configurar ou rodar servidores de banco de dados físicos ou APIs complexas (como Spring Boot) no ambiente de testes local.

---

## 🚀 Principais Funcionalidades

1. **🔑 Login Simulado:**
   * Controle de sessão simples gravado em `sessionStorage` para simular o acesso restrito da equipe da clínica.

2. **📊 Painel Geral (Dashboard):**
   * Indicadores dinâmicos de atendimento (Pacientes Cadastrados, Consultas Agendadas, Realizadas e Canceladas).
   * Grade de atendimento diário exibindo as próximas consultas em tempo real.
   * Acesso simplificado a atalhos rápidos de cadastro e agendamento.

3. **👤 CRUD de Pacientes:**
   * **Cadastro:** Validação robusta de duplicidade (impede o cadastro de e-mails ou CPFs já existentes).
   * **Listagem:** Tabela com busca reativa instantânea (filtra por nome ou CPF à medida que o usuário digita).
   * **Edição:** Alteração de dados cadastrais via modal interativo.
   * **Exclusão:** Limpeza segura de registros com **exclusão em cascata** (remove automaticamente todas as consultas futuras do paciente para manter a consistência).

4. **📅 CRUD de Consultas (Agendamentos):**
   * **Agendamento:** Assistente intuitivo com preenchimento dinâmico de médicos ativos e lista de pacientes.
   * **Agenda & Histórico:** Controle total de prontuários com status coloridos parametrizados (*Agendada*, *Realizada* e *Cancelada*).
   * **Reagendamento:** Ajuste rápido de data, hora e observações clínicas via modal.
   * **Cancelamento:** Ação de um clique com validação para consultas já finalizadas.

---

## 🛠️ Tecnologias Utilizadas

* **React (Single Page Application)** - Estruturação de componentes e gerenciamento de estado.
* **Vite** - Ferramenta de build ultra-rápida e empacotamento.
* **IndexedDB API** - Banco de dados relacional/objeto transacional embutido no navegador para persistência durável dos dados.
* **Bootstrap 4 & FontAwesome** - Estilização baseada no consagrado template profissional *SB Admin 2*.

---

## 📁 Estrutura de Pastas Simplificada

```text
├── public/
│   ├── css/          # Estilos CSS compilados do SB Admin 2
│   ├── img/          # Logotipos (símbolo reduzido CEUB) e ilustrações
│   └── vendor/       # Bibliotecas de terceiros (FontAwesome, Bootstrap, jQuery)
├── src/
│   ├── assets/       # Imagens e mídias internas do React
│   ├── App.css       # Overrides de estilo customizados
│   ├── App.jsx       # Interface principal, telas e modais
│   ├── db.js         # Wrapper e lógica de transações do IndexedDB (Banco Local)
│   ├── index.css     # Estilos globais e reset
│   └── main.jsx      # Inicialização do React
├── index.html        # Ponto de entrada HTML com os cabeçalhos de estilos do template
├── package.json      # Dependências e scripts do NPM
└── vite.config.js    # Configurações do Vite
```

---

## 💾 Persistência de Dados (IndexedDB)

Os dados são armazenados na **IndexedDB** do navegador sob o nome de `ClinicaMedicaDB`. 

No primeiro carregamento da aplicação, o banco detecta que as tabelas estão vazias e faz uma carga inicial automática (**Seed Data**) contendo:
* **3 Pacientes de Teste** (Ana Silva, Bruno Santos, Carlos Lima)
* **3 Médicos** (Dr. Roberto Castro - Clínico, Dra. Heloísa Ramos - Pediatra, Dr. Marcos Souza - Cardiologista)
* **4 Consultas de Histórico**

Toda e qualquer alteração posterior fica salva na máquina de forma durável. Você pode recarregar a página ou fechar o navegador que os dados continuarão lá.

---

## ⚙️ Instalação e Execução

### Pré-requisitos
Certifique-se de ter o [Node.js](https://nodejs.org/) instalado em sua máquina.

### Passos para rodar
1. Navegue até a pasta do repositório:
   ```bash
   cd c:\Users\joaov\Documents\Repositorios\repo-aulaBootstrap
   ```
2. Instale as dependências do projeto:
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento local:
   ```bash
   npm run dev
   ```
4. Acesse o endereço informado no seu console (por padrão `http://localhost:5173`).

### Login de Acesso
Use qualquer e-mail e senha para acessar (exemplo de e-mail mockado: `admin@clinica.com` / senha: `qualquer_senha`).
