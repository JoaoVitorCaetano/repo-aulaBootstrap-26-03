import React, { useState, useEffect } from 'react';
import './App.css';
import { getAll, addRecord, updateRecord, deleteRecord } from './db';

function App() {
  // =========================================================================
  // ESTADOS DO SISTEMA (Populados a partir do IndexedDB)
  // =========================================================================
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [consultas, setConsultas] = useState([]);

  // Estados de UI/Navegação
  const [sidebarToggled, setSidebarToggled] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null); // 'pacientes' | 'consultas' | null
  const [searchQuery, setSearchQuery] = useState('');

  // Formulários de Edição / Exclusão (Modais)
  const [patientToEdit, setPatientToEdit] = useState(null);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [appointmentToEdit, setAppointmentToEdit] = useState(null);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);

  // Formulários de Cadastro (Novos Registros)
  const [novoPaciente, setNovoPaciente] = useState({ nome: '', cpf: '', dataNascimento: '', telefone: '', email: '', senha: '' });
  const [novaConsulta, setNovaConsulta] = useState({ pacienteId: '', medicoId: '', dataHora: '', observacoes: '' });

  // Credenciais de Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // =========================================================================
  // CARREGAR DADOS DO INDEXEDDB
  // =========================================================================
  useEffect(() => {
    // Carrega Pacientes do banco IndexedDB
    getAll('pacientes')
      .then(setPacientes)
      .catch(err => console.error('Erro ao carregar pacientes do IndexedDB:', err));

    // Carrega Médicos do banco IndexedDB
    getAll('medicos')
      .then(setMedicos)
      .catch(err => console.error('Erro ao carregar medicos do IndexedDB:', err));

    // Carrega Consultas do banco IndexedDB
    getAll('consultas')
      .then(setConsultas)
      .catch(err => console.error('Erro ao carregar consultas do IndexedDB:', err));

    // Carrega Sessão do Usuário
    const sessionUser = sessionStorage.getItem('clinica_user');
    if (sessionUser) {
      setUser(JSON.parse(sessionUser));
    }
  }, []);

  // =========================================================================
  // EVENTOS E FUNÇÕES DE NEGÓCIO (INTEGRADAS COM INDEXEDDB)
  // =========================================================================
  
  // Realizar Login
  const handleLogin = (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setLoginError('Por favor, preencha todos os campos.');
      return;
    }
    const userSession = { email: loginEmail, name: 'Atendente Clínica' };
    setUser(userSession);
    sessionStorage.setItem('clinica_user', JSON.stringify(userSession));
    setActivePage('dashboard');
    setLoginError('');
  };

  // Logoff
  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('clinica_user');
  };

  // Cadastrar Paciente
  const handleAddPaciente = (e) => {
    e.preventDefault();
    if (pacientes.some(p => p.cpf === novoPaciente.cpf)) {
      alert('Já existe um paciente cadastrado com este CPF.');
      return;
    }
    if (pacientes.some(p => p.email === novoPaciente.email)) {
      alert('Já existe um paciente cadastrado com este E-mail.');
      return;
    }

    const id = pacientes.length > 0 ? Math.max(...pacientes.map(p => p.id)) + 1 : 1;
    const record = { id, ...novoPaciente };

    addRecord('pacientes', record)
      .then(() => {
        setPacientes([...pacientes, record]);
        alert('Paciente cadastrado com sucesso no banco de dados local!');
        setNovoPaciente({ nome: '', cpf: '', dataNascimento: '', telefone: '', email: '', senha: '' });
        setActivePage('paciente-lista');
      })
      .catch(err => {
        console.error('Erro ao persistir paciente:', err);
        alert('Erro ao salvar paciente no banco de dados local.');
      });
  };

  // Editar Paciente
  const handleUpdatePaciente = (e) => {
    e.preventDefault();
    updateRecord('pacientes', patientToEdit)
      .then(() => {
        setPacientes(pacientes.map(p => p.id === patientToEdit.id ? patientToEdit : p));
        setPatientToEdit(null);
        alert('Cadastro do paciente atualizado com sucesso!');
      })
      .catch(err => {
        console.error('Erro ao atualizar paciente:', err);
        alert('Erro ao salvar as modificações do paciente.');
      });
  };

  // Excluir Paciente (e limpar as consultas dele em cascata no banco local)
  const handleDeletePaciente = () => {
    deleteRecord('pacientes', patientToDelete.id)
      .then(() => {
        setPacientes(pacientes.filter(p => p.id !== patientToDelete.id));
        
        // Remove em cascata todas as consultas desse paciente
        const consultasAssociadas = consultas.filter(c => c.pacienteId === patientToDelete.id);
        const promises = consultasAssociadas.map(c => deleteRecord('consultas', c.id));
        
        Promise.all(promises)
          .then(() => {
            setConsultas(consultas.filter(c => c.pacienteId !== patientToDelete.id));
            setPatientToDelete(null);
            alert('Paciente e consultas relacionadas foram removidos do banco local!');
          })
          .catch(err => {
            console.error('Erro ao remover consultas em cascata:', err);
            setPatientToDelete(null);
            alert('Paciente removido, mas houve um erro ao limpar as consultas no banco local.');
          });
      })
      .catch(err => {
        console.error('Erro ao remover paciente:', err);
        alert('Erro ao excluir o paciente do banco local.');
      });
  };

  // Cadastrar Consulta
  const handleAddConsulta = (e) => {
    e.preventDefault();
    if (!novaConsulta.pacienteId || !novaConsulta.medicoId || !novaConsulta.dataHora) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const id = consultas.length > 0 ? Math.max(...consultas.map(c => c.id)) + 1 : 1;
    const record = {
      id,
      pacienteId: parseInt(novaConsulta.pacienteId),
      medicoId: parseInt(novaConsulta.medicoId),
      dataHora: novaConsulta.dataHora,
      status: 'Agendada',
      observacoes: novaConsulta.observacoes
    };

    addRecord('consultas', record)
      .then(() => {
        setConsultas([...consultas, record]);
        alert('Consulta agendada e registrada no banco local!');
        setNovaConsulta({ pacienteId: '', medicoId: '', dataHora: '', observacoes: '' });
        setActivePage('consulta-lista');
      })
      .catch(err => {
        console.error('Erro ao registrar consulta:', err);
        alert('Erro ao agendar consulta no banco local.');
      });
  };

  // Editar Consulta (Reagendamento)
  const handleUpdateConsulta = (e) => {
    e.preventDefault();
    const updatedRecord = {
      ...appointmentToEdit,
      pacienteId: parseInt(appointmentToEdit.pacienteId),
      medicoId: parseInt(appointmentToEdit.medicoId)
    };

    updateRecord('consultas', updatedRecord)
      .then(() => {
        setConsultas(consultas.map(c => c.id === appointmentToEdit.id ? updatedRecord : c));
        setAppointmentToEdit(null);
        alert('Consulta reagendada com sucesso!');
      })
      .catch(err => {
        console.error('Erro ao atualizar consulta:', err);
        alert('Erro ao reagendar consulta no banco local.');
      });
  };

  // Cancelar Consulta
  const handleCancelConsulta = () => {
    const updatedRecord = { ...appointmentToCancel, status: 'Cancelada' };
    
    updateRecord('consultas', updatedRecord)
      .then(() => {
        setConsultas(consultas.map(c => c.id === appointmentToCancel.id ? updatedRecord : c));
        setAppointmentToCancel(null);
        alert('Consulta cancelada com sucesso no banco de dados!');
      })
      .catch(err => {
        console.error('Erro ao cancelar consulta:', err);
        alert('Erro ao atualizar o cancelamento no banco local.');
      });
  };

  // Mapeadores de Nome para exibição em tabelas
  const getPacienteName = (id) => {
    const p = pacientes.find(p => p.id === id);
    return p ? p.nome : `Paciente ${id}`;
  };

  const getMedicoName = (id) => {
    const m = medicos.find(m => m.id === id);
    return m ? m.nome : `Médico ${id}`;
  };

  // =========================================================================
  // VIEW RENDERER (Navegação SPA)
  // =========================================================================
  
  // 1. TELA DE LOGIN (Se não houver usuário logado)
  if (!user) {
    return (
      <div className="bg-gradient-primary d-flex align-items-center justify-content-center" style={{ minHeight: '100vh', width: '100%' }}>
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-xl-6 col-lg-8 col-md-9">
              <div className="card o-hidden border-0 shadow-lg my-5">
                <div className="card-body p-0">
                  <div className="p-5">
                    <div className="text-center mb-4">
                      <div className="mb-2">
                        <img src="/img/logo-ceub-negativa-colorida.webp" alt="logo CEUB" style={{ maxWidth: '65px', filter: 'brightness(0.3)' }} />
                      </div>
                      <h1 className="h4 text-gray-900 font-weight-bold">Clínica CEUB Saúde - Acesso</h1>
                    </div>
                    {loginError && <div className="alert alert-danger py-2 small">{loginError}</div>}
                    <form className="user" onSubmit={handleLogin}>
                      <div className="form-group">
                        <input
                          type="email"
                          className="form-control form-control-user"
                          placeholder="Digite o e-mail (Ex: admin@clinica.com)"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <input
                          type="password"
                          className="form-control form-control-user"
                          placeholder="Senha de acesso"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-user btn-block font-weight-bold">
                        Entrar no Sistema
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LAYOUT DA APLICAÇÃO PRINCIPAL (Usuário Logado)
  // =========================================================================
  return (
    <div id="wrapper" style={{ minHeight: '100vh', display: 'flex', width: '100%' }}>
      
      {/* SIDEBAR */}
      <ul className={`navbar-nav bg-gradient-primary sidebar sidebar-dark accordion ${sidebarToggled ? 'toggled' : ''}`} id="accordionSidebar">
        
        <a className="sidebar-brand d-flex align-items-center justify-content-center" href="#" onClick={(e) => { e.preventDefault(); setActivePage('dashboard'); }}>
          <div className="sidebar-brand-icon mr-2">
            <img src="/img/logo-ceub-negativa-colorida.webp" alt="logo" style={{ width: '32px' }} />
          </div>
          <div className="sidebar-brand-text mx-1 font-weight-bold text-white text-capitalize" style={{ fontSize: '0.85rem', letterSpacing: '0.5px' }}>CEUB Saúde</div>
        </a>

        <hr className="sidebar-divider my-0" />

        <li className={`nav-item ${activePage === 'dashboard' ? 'active' : ''}`}>
          <a className="nav-link cursor-pointer" onClick={() => { setActivePage('dashboard'); setSearchQuery(''); }}>
            <i className="fas fa-fw fa-tachometer-alt"></i>
            <span>Dashboard</span>
          </a>
        </li>

        <hr className="sidebar-divider" />

        <div className="sidebar-heading">Clínica</div>

        {/* PACIENTES COLLAPSIBLE */}
        <li className={`nav-item ${['paciente-form', 'paciente-lista'].includes(activePage) ? 'active' : ''}`}>
          <a
            className={`nav-link cursor-pointer ${activeDropdown === 'pacientes' ? '' : 'collapsed'}`}
            onClick={() => setActiveDropdown(activeDropdown === 'pacientes' ? null : 'pacientes')}
          >
            <i className="fas fa-fw fa-user"></i>
            <span>Pacientes</span>
          </a>
          <div className={`collapse ${activeDropdown === 'pacientes' ? 'show' : ''}`}>
            <div className="bg-white py-2 collapse-inner rounded">
              <h6 className="collapse-header">Gestão de Pacientes:</h6>
              <a className={`collapse-item cursor-pointer ${activePage === 'paciente-form' ? 'active' : ''}`} onClick={() => { setActivePage('paciente-form'); setSearchQuery(''); }}>Novo Paciente</a>
              <a className={`collapse-item cursor-pointer ${activePage === 'paciente-lista' ? 'active' : ''}`} onClick={() => { setActivePage('paciente-lista'); setSearchQuery(''); }}>Listar Pacientes</a>
            </div>
          </div>
        </li>

        {/* CONSULTAS COLLAPSIBLE */}
        <li className={`nav-item ${['consulta-form', 'consulta-lista'].includes(activePage) ? 'active' : ''}`}>
          <a
            className={`nav-link cursor-pointer ${activeDropdown === 'consultas' ? '' : 'collapsed'}`}
            onClick={() => setActiveDropdown(activeDropdown === 'consultas' ? null : 'consultas')}
          >
            <i className="fas fa-fw fa-calendar-alt"></i>
            <span>Consultas</span>
          </a>
          <div className={`collapse ${activeDropdown === 'consultas' ? 'show' : ''}`}>
            <div className="bg-white py-2 collapse-inner rounded">
              <h6 className="collapse-header">Gestão de Consultas:</h6>
              <a className={`collapse-item cursor-pointer ${activePage === 'consulta-form' ? 'active' : ''}`} onClick={() => { setActivePage('consulta-form'); setSearchQuery(''); }}>Agendar Consulta</a>
              <a className={`collapse-item cursor-pointer ${activePage === 'consulta-lista' ? 'active' : ''}`} onClick={() => { setActivePage('consulta-lista'); setSearchQuery(''); }}>Agenda/Histórico</a>
            </div>
          </div>
        </li>

        <hr className="sidebar-divider d-none d-md-block" />

        <div className="text-center d-none d-md-inline">
          <button className="rounded-circle border-0" id="sidebarToggle" onClick={() => setSidebarToggled(!sidebarToggled)}></button>
        </div>
      </ul>

      {/* CONTENT WRAPPER */}
      <div id="content-wrapper" className="d-flex flex-column" style={{ flex: 1 }}>
        <div id="content">
          
          {/* TOPBAR */}
          <nav className="navbar navbar-expand navbar-light bg-white topbar mb-4 static-top shadow">
            <button id="sidebarToggleTop" className="btn btn-link d-md-none rounded-circle mr-3" onClick={() => setSidebarToggled(!sidebarToggled)}>
              <i className="fa fa-bars"></i>
            </button>

            {/* Topbar Search */}
            <div className="d-none d-sm-inline-block form-inline mr-auto ml-md-3 my-2 my-md-0 mw-100 navbar-search">
              <div className="input-group">
                <input
                  type="text"
                  className="form-control bg-light border-0 small"
                  placeholder="Pesquisar..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="input-group-append">
                  <button className="btn btn-primary" type="button">
                    <i className="fas fa-search fa-sm"></i>
                  </button>
                </div>
              </div>
            </div>

            <ul className="navbar-nav ml-auto">
              <div className="topbar-divider d-none d-sm-block"></div>
              
              {/* User Dropdown */}
              <li className="nav-item dropdown no-arrow">
                <a className="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
                  <span className="mr-2 d-none d-lg-inline text-gray-600 small">{user.name}</span>
                  <img className="img-profile rounded-circle" src="/img/undraw_profile.svg" alt="profile" />
                </a>
                <div className="dropdown-menu dropdown-menu-right shadow animated--grow-in show-hover" aria-labelledby="userDropdown">
                  <span className="dropdown-item text-gray-500 small">{user.email}</span>
                  <div className="dropdown-divider"></div>
                  <a className="dropdown-item cursor-pointer" onClick={handleLogout}>
                    <i className="fas fa-sign-out-alt fa-sm fa-fw mr-2 text-gray-400"></i>
                    Sair
                  </a>
                </div>
              </li>
            </ul>
          </nav>

          {/* MAIN PAGE PANEL CONTAINER */}
          <div className="container-fluid">

            {/* A. DASHBOARD VIEW */}
            {activePage === 'dashboard' && (
              <>
                <div className="d-sm-flex align-items-center justify-content-between mb-4">
                  <h1 className="h3 mb-0 text-gray-800">Painel Geral</h1>
                </div>

                {/* Info Cards Row */}
                <div className="row">
                  <div className="col-xl-3 col-md-6 mb-4">
                    <div className="card border-left-primary shadow h-100 py-2">
                      <div className="card-body">
                        <div className="row no-gutters align-items-center">
                          <div className="col mr-2">
                            <div className="text-xs font-weight-bold text-primary text-uppercase mb-1">Pacientes Cadastrados</div>
                            <div className="h5 mb-0 font-weight-bold text-gray-800">{pacientes.length}</div>
                          </div>
                          <div className="col-auto">
                            <i className="fas fa-user fa-2x text-gray-300"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-xl-3 col-md-6 mb-4">
                    <div className="card border-left-success shadow h-100 py-2">
                      <div className="card-body">
                        <div className="row no-gutters align-items-center">
                          <div className="col mr-2">
                            <div className="text-xs font-weight-bold text-success text-uppercase mb-1">Consultas Agendadas</div>
                            <div className="h5 mb-0 font-weight-bold text-gray-800">
                              {consultas.filter(c => c.status === 'Agendada').length}
                            </div>
                          </div>
                          <div className="col-auto">
                            <i className="fas fa-calendar-check fa-2x text-gray-300"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-xl-3 col-md-6 mb-4">
                    <div className="card border-left-info shadow h-100 py-2">
                      <div className="card-body">
                        <div className="row no-gutters align-items-center">
                          <div className="col mr-2">
                            <div className="text-xs font-weight-bold text-info text-uppercase mb-1">Consultas Realizadas</div>
                            <div className="h5 mb-0 font-weight-bold text-gray-800">
                              {consultas.filter(c => c.status === 'Realizada').length}
                            </div>
                          </div>
                          <div className="col-auto">
                            <i className="fas fa-check-circle fa-2x text-gray-300"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-xl-3 col-md-6 mb-4">
                    <div className="card border-left-danger shadow h-100 py-2">
                      <div className="card-body">
                        <div className="row no-gutters align-items-center">
                          <div className="col mr-2">
                            <div className="text-xs font-weight-bold text-danger text-uppercase mb-1">Cancelamentos</div>
                            <div className="h5 mb-0 font-weight-bold text-gray-800">
                              {consultas.filter(c => c.status === 'Cancelada').length}
                            </div>
                          </div>
                          <div className="col-auto">
                            <i className="fas fa-times-circle fa-2x text-gray-300"></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dashboard Details Row */}
                <div className="row mt-4">
                  
                  {/* Appointments Table */}
                  <div className="col-lg-8 mb-4">
                    <div className="card shadow mb-4">
                      <div className="card-header py-3">
                        <h6 className="m-0 font-weight-bold text-primary">Agenda Geral de Atendimento</h6>
                      </div>
                      <div className="card-body">
                        <div className="table-responsive">
                          <table className="table table-bordered table-striped" width="100%" cellSpacing="0">
                            <thead>
                              <tr>
                                <th>Data/Hora</th>
                                <th>Paciente</th>
                                <th>Médico</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {consultas.slice(0, 5).map(c => {
                                let badge = 'badge-primary';
                                if (c.status === 'Realizada') badge = 'badge-success';
                                if (c.status === 'Cancelada') badge = 'badge-danger';
                                return (
                                  <tr key={c.id}>
                                    <td>{c.dataHora.replace('T', ' ')}</td>
                                    <td>{getPacienteName(c.pacienteId)}</td>
                                    <td>{getMedicoName(c.medicoId)}</td>
                                    <td><span className={`badge ${badge}`}>{c.status}</span></td>
                                  </tr>
                                );
                              })}
                              {consultas.length === 0 && (
                                <tr>
                                  <td colSpan="4" className="text-center py-3">Nenhuma consulta agendada no momento.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Quick Actions */}
                  <div className="col-lg-4 mb-4">
                    <div className="card shadow mb-4">
                      <div className="card-header py-3">
                        <h6 className="m-0 font-weight-bold text-primary">Ações Rápidas</h6>
                      </div>
                      <div className="card-body">
                        <p className="text-justify text-xs text-gray-600 mb-3">
                          <i className="fas fa-database text-success mr-1"></i> Banco Local <strong>IndexedDB</strong> ativo no navegador.
                        </p>
                        <button className="btn btn-primary btn-block mb-3 py-2" onClick={() => setActivePage('paciente-form')}>
                          <i className="fas fa-user-plus mr-2"></i> Cadastrar Paciente
                        </button>
                        <button className="btn btn-success btn-block py-2" onClick={() => setActivePage('consulta-form')}>
                          <i className="fas fa-calendar-plus mr-2"></i> Agendar Consulta
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* B. PACIENTE CADASTRO VIEW */}
            {activePage === 'paciente-form' && (
              <div className="row mb-5">
                <div className="col-12">
                  <h1 className="h3 mb-4 text-gray-800">Novo Paciente</h1>
                  <div className="card shadow mb-4">
                    <div className="card-header py-3">
                      <h6 className="m-0 font-weight-bold text-primary">Preencha a Ficha Cadastral</h6>
                    </div>
                    <div className="card-body">
                      <form onSubmit={handleAddPaciente}>
                        <div className="row mb-3">
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Nome Completo <span className="text-danger">*</span></label>
                            <input
                              type="text"
                              className="form-control"
                              required
                              placeholder="Nome completo do paciente"
                              value={novoPaciente.nome}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, nome: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">CPF <span className="text-danger">*</span></label>
                            <input
                              type="text"
                              className="form-control"
                              required
                              placeholder="000.000.000-00"
                              value={novoPaciente.cpf}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, cpf: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Data de Nascimento <span className="text-danger">*</span></label>
                            <input
                              type="date"
                              className="form-control"
                              required
                              value={novoPaciente.dataNascimento}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, dataNascimento: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Telefone <span className="text-danger">*</span></label>
                            <input
                              type="text"
                              className="form-control"
                              required
                              placeholder="(11) 91234-5678"
                              value={novoPaciente.telefone}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, telefone: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="row mb-4">
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Email <span className="text-danger">*</span></label>
                            <input
                              type="email"
                              className="form-control"
                              required
                              placeholder="email@exemplo.com"
                              value={novoPaciente.email}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, email: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Senha de Acesso <span className="text-danger">*</span></label>
                            <input
                              type="password"
                              className="form-control"
                              required
                              placeholder="Defina uma senha"
                              value={novoPaciente.senha}
                              onChange={(e) => setNovoPaciente({ ...novoPaciente, senha: e.target.value })}
                            />
                          </div>
                        </div>

                        <hr />
                        <button type="submit" className="btn btn-primary px-4 mr-2">Salvar Cadastro</button>
                        <button type="reset" className="btn btn-outline-secondary px-4" onClick={() => setNovoPaciente({ nome: '', cpf: '', dataNascimento: '', telefone: '', email: '', senha: '' })}>Limpar</button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* C. PACIENTE LISTA VIEW */}
            {activePage === 'paciente-lista' && (
              <div className="row mb-5">
                <div className="col-12">
                  <div className="d-sm-flex align-items-center justify-content-between mb-4">
                    <h1 className="h3 mb-0 text-gray-800">Listagem de Pacientes</h1>
                    <button className="btn btn-primary btn-sm" onClick={() => setActivePage('paciente-form')}>
                      <i className="fas fa-plus fa-sm text-white-50"></i> Novo Paciente
                    </button>
                  </div>

                  <div className="card shadow mb-4">
                    <div className="card-header py-3 d-flex align-items-center justify-content-between">
                      <h6 className="m-0 font-weight-bold text-primary">Pacientes Cadastrados</h6>
                      
                      <input
                        type="text"
                        className="form-control form-control-sm w-25"
                        placeholder="Filtrar por nome ou CPF..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="card-body">
                      <div className="table-responsive">
                        <table className="table table-bordered table-striped" width="100%" cellSpacing="0">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Nome</th>
                              <th>CPF</th>
                              <th>Telefone</th>
                              <th>Email</th>
                              <th className="text-center">Ações</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pacientes
                              .filter(p => p.nome.toLowerCase().includes(searchQuery.toLowerCase()) || p.cpf.includes(searchQuery))
                              .map(p => (
                                <tr key={p.id}>
                                  <td>{p.id}</td>
                                  <td>{p.nome}</td>
                                  <td>{p.cpf}</td>
                                  <td>{p.telefone}</td>
                                  <td>{p.email}</td>
                                  <td className="text-center">
                                    <button className="btn btn-primary btn-sm mx-1" title="Editar" onClick={() => setPatientToEdit(p)}>
                                      <i className="fas fa-edit"></i>
                                    </button>
                                    <button className="btn btn-danger btn-sm mx-1" title="Excluir" onClick={() => setPatientToDelete(p)}>
                                      <i className="fas fa-trash"></i>
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            {pacientes.filter(p => p.nome.toLowerCase().includes(searchQuery.toLowerCase()) || p.cpf.includes(searchQuery)).length === 0 && (
                              <tr>
                                <td colSpan="6" className="text-center py-3">Nenhum paciente cadastrado encontrado.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* D. CONSULTA CADASTRO VIEW */}
            {activePage === 'consulta-form' && (
              <div className="row mb-5">
                <div className="col-12">
                  <h1 className="h3 mb-4 text-gray-800">Agendar Consulta</h1>
                  <div className="card shadow mb-4">
                    <div className="card-header py-3">
                      <h6 className="m-0 font-weight-bold text-primary">Preencha os Dados de Agendamento</h6>
                    </div>
                    <div className="card-body">
                      <form onSubmit={handleAddConsulta}>
                        <div className="row mb-3">
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Paciente <span className="text-danger">*</span></label>
                            <select
                              className="custom-select"
                              required
                              value={novaConsulta.pacienteId}
                              onChange={(e) => setNovaConsulta({ ...novaConsulta, pacienteId: e.target.value })}
                            >
                              <option value="" disabled>Selecione um paciente...</option>
                              {pacientes.map(p => (
                                <option key={p.id} value={p.id}>{p.nome} (CPF: {p.cpf})</option>
                              ))}
                            </select>
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Médico <span className="text-danger">*</span></label>
                            <select
                              className="custom-select"
                              required
                              value={novaConsulta.medicoId}
                              onChange={(e) => setNovaConsulta({ ...novaConsulta, medicoId: e.target.value })}
                            >
                              <option value="" disabled>Selecione um médico...</option>
                              {medicos.map(m => (
                                <option key={m.id} value={m.id}>{m.nome} - {m.especialidade}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="row mb-3">
                          <div className="col-md-6 mb-3">
                            <label className="font-weight-bold text-sm">Data e Hora <span className="text-danger">*</span></label>
                            <input
                              type="datetime-local"
                              className="form-control"
                              required
                              value={novaConsulta.dataHora}
                              onChange={(e) => setNovaConsulta({ ...novaConsulta, dataHora: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="row mb-4">
                          <div className="col-12 mb-3">
                            <label className="font-weight-bold text-sm">Observações da Consulta</label>
                            <textarea
                              className="form-control"
                              rows="4"
                              placeholder="Informações adicionais do paciente..."
                              value={novaConsulta.observacoes}
                              onChange={(e) => setNovaConsulta({ ...novaConsulta, observacoes: e.target.value })}
                            />
                          </div>
                        </div>

                        <hr />
                        <button type="submit" className="btn btn-primary px-4 mr-2">Agendar Consulta</button>
                        <button type="reset" className="btn btn-outline-secondary px-4" onClick={() => setNovaConsulta({ pacienteId: '', medicoId: '', dataHora: '', observacoes: '' })}>Limpar</button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* E. CONSULTA LISTA VIEW */}
            {activePage === 'consulta-lista' && (
              <div className="row mb-5">
                <div className="col-12">
                  <div className="d-sm-flex align-items-center justify-content-between mb-4">
                    <h1 className="h3 mb-0 text-gray-800">Agenda & Histórico</h1>
                    <button className="btn btn-success btn-sm" onClick={() => setActivePage('consulta-form')}>
                      <i className="fas fa-plus fa-sm text-white-50"></i> Nova Consulta
                    </button>
                  </div>

                  <div className="card shadow mb-4">
                    <div className="card-header py-3 d-flex align-items-center justify-content-between">
                      <h6 className="m-0 font-weight-bold text-primary">Consultas Registradas</h6>
                      
                      <input
                        type="text"
                        className="form-control form-control-sm w-25"
                        placeholder="Filtrar por nome do paciente..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="card-body">
                      <div className="table-responsive">
                        <table className="table table-bordered table-striped" width="100%" cellSpacing="0">
                          <thead>
                            <tr>
                              <th>Data/Hora</th>
                              <th>Paciente</th>
                              <th>Médico</th>
                              <th>Status</th>
                              <th>Observações</th>
                              <th className="text-center">Ações</th>
                            </tr>
                          </thead>
                          <tbody>
                            {consultas
                              .filter(c => getPacienteName(c.pacienteId).toLowerCase().includes(searchQuery.toLowerCase()))
                              .map(c => {
                                let badge = 'badge-primary';
                                if (c.status === 'Realizada') badge = 'badge-success';
                                if (c.status === 'Cancelada') badge = 'badge-danger';
                                
                                const isFinalized = c.status === 'Realizada' || c.status === 'Cancelada';

                                return (
                                  <tr key={c.id}>
                                    <td>{c.dataHora.replace('T', ' ')}</td>
                                    <td>{getPacienteName(c.pacienteId)}</td>
                                    <td>{getMedicoName(c.medicoId)}</td>
                                    <td><span className={`badge ${badge}`}>{c.status}</span></td>
                                    <td className="text-truncate" style={{ maxWidth: '200px' }}>{c.observacoes || '-'}</td>
                                    <td className="text-center">
                                      <button className="btn btn-primary btn-sm mx-1" title="Reagendar/Editar" onClick={() => setAppointmentToEdit(c)}>
                                        <i className="fas fa-edit"></i>
                                      </button>
                                      <button 
                                        className="btn btn-danger btn-sm mx-1" 
                                        title="Cancelar Consulta" 
                                        onClick={() => setAppointmentToCancel(c)}
                                        disabled={isFinalized}
                                        style={isFinalized ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                                      >
                                        <i className="fas fa-times"></i>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            {consultas.filter(c => getPacienteName(c.pacienteId).toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                              <tr>
                                <td colSpan="6" className="text-center py-3">Nenhuma consulta agendada encontrada.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* FOOTER */}
        <footer className="sticky-footer bg-white mt-auto">
          <div className="container my-auto">
            <div className="copyright text-center my-auto">
              <span>Copyright &copy; CEUB Clínica Médica 2026</span>
            </div>
          </div>
        </footer>
      </div>

      {/* =========================================================================
      MODAIS DE EDIÇÃO E CONFIRMAÇÃO (CLIENT-SIDE MODALS)
      ========================================================================= */}

      {/* MODAL 1: EDITAR PACIENTE */}
      {patientToEdit && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-weight-bold text-primary">Editar Paciente</h5>
                <button type="button" className="close" onClick={() => setPatientToEdit(null)}>
                  <span>&times;</span>
                </button>
              </div>
              <form onSubmit={handleUpdatePaciente}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Nome Completo</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={patientToEdit.nome}
                      onChange={(e) => setPatientToEdit({ ...patientToEdit, nome: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">CPF</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={patientToEdit.cpf}
                      onChange={(e) => setPatientToEdit({ ...patientToEdit, cpf: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Telefone</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={patientToEdit.telefone}
                      onChange={(e) => setPatientToEdit({ ...patientToEdit, telefone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={patientToEdit.email}
                      onChange={(e) => setPatientToEdit({ ...patientToEdit, email: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setPatientToEdit(null)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary">Salvar Alterações</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DELETAR PACIENTE */}
      {patientToDelete && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-weight-bold text-danger">Confirmar Exclusão</h5>
                <button type="button" className="close" onClick={() => setPatientToDelete(null)}>
                  <span>&times;</span>
                </button>
              </div>
              <div className="modal-body text-gray-800">
                <p>Você tem certeza que deseja excluir o paciente <strong>{patientToDelete.nome}</strong>?</p>
                <p className="text-danger font-weight-bold small"><i className="fas fa-exclamation-triangle"></i> Atenção: Isto removerá todas as consultas marcadas para este paciente permanentemente!</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setPatientToDelete(null)}>Cancelar</button>
                <button type="button" className="btn btn-danger" onClick={handleDeletePaciente}>Excluir Paciente</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDITAR/REAGENDAR CONSULTA */}
      {appointmentToEdit && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-weight-bold text-primary">Reagendar / Editar Consulta</h5>
                <button type="button" className="close" onClick={() => setAppointmentToEdit(null)}>
                  <span>&times;</span>
                </button>
              </div>
              <form onSubmit={handleUpdateConsulta}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Paciente</label>
                    <select
                      className="custom-select"
                      required
                      value={appointmentToEdit.pacienteId}
                      onChange={(e) => setAppointmentToEdit({ ...appointmentToEdit, pacienteId: e.target.value })}
                    >
                      {pacientes.map(p => (
                        <option key={p.id} value={p.id}>{p.nome}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Médico</label>
                    <select
                      className="custom-select"
                      required
                      value={appointmentToEdit.medicoId}
                      onChange={(e) => setAppointmentToEdit({ ...appointmentToEdit, medicoId: e.target.value })}
                    >
                      {medicos.map(m => (
                        <option key={m.id} value={m.id}>{m.nome} - {m.especialidade}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Data e Hora</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      required
                      value={appointmentToEdit.dataHora}
                      onChange={(e) => setAppointmentToEdit({ ...appointmentToEdit, dataHora: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Status da Consulta</label>
                    <select
                      className="custom-select"
                      required
                      value={appointmentToEdit.status}
                      onChange={(e) => setAppointmentToEdit({ ...appointmentToEdit, status: e.target.value })}
                    >
                      <option value="Agendada">Agendada</option>
                      <option value="Realizada">Realizada</option>
                      <option value="Cancelada">Cancelada</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="font-weight-bold text-sm">Observações</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={appointmentToEdit.observacoes || ''}
                      onChange={(e) => setAppointmentToEdit({ ...appointmentToEdit, observacoes: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setAppointmentToEdit(null)}>Cancelar</button>
                  <button type="submit" className="btn btn-primary">Salvar Alterações</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CANCELAR CONSULTA */}
      {appointmentToCancel && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title font-weight-bold text-danger">Cancelar Consulta</h5>
                <button type="button" className="close" onClick={() => setAppointmentToCancel(null)}>
                  <span>&times;</span>
                </button>
              </div>
              <div className="modal-body text-gray-800">
                <p>Tem certeza que deseja cancelar a consulta de <strong>{getPacienteName(appointmentToCancel.pacienteId)}</strong> com o <strong>{getMedicoName(appointmentToCancel.medicoId)}</strong> agendada para <strong>{appointmentToCancel.dataHora.replace('T', ' ')}</strong>?</p>
                <p className="text-gray-600 small">O status da consulta será permanentemente marcado como <strong>Cancelada</strong> na listagem e histórico.</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAppointmentToCancel(null)}>Voltar</button>
                <button type="button" className="btn btn-danger" onClick={handleCancelConsulta}>Cancelar Consulta</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
