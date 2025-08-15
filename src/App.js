import React, { useState, useEffect } from 'react';
import { Play, Square, GitBranch, Skull, UserX, Info, Zap, Clock, Pause } from 'lucide-react';
import './App.css';

const initialProcesses = [
  { pid: 1, ppid: null, status: 'running', name: 'init', createTime: Date.now() },
];

const ProcessNode = ({ process, isSelected, onClick, children, level = 0 }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'running':
        return {
          className: 'process-running',
          icon: <Zap size={16} />,
          description: 'Process is actively executing'
        };
      case 'sleeping':
        return {
          className: 'process-sleeping',
          icon: <Clock size={16} />,
          description: 'Process is waiting for an event'
        };
      case 'stopped':
        return {
          className: 'process-stopped',
          icon: <Pause size={16} />,
          description: 'Process execution is suspended'
        };
      case 'zombie':
        return {
          className: 'process-zombie',
          icon: <Skull size={16} />,
          description: 'Process finished but parent hasn\'t read exit status'
        };
      case 'orphan':
        return {
          className: 'process-orphan',
          icon: <UserX size={16} />,
          description: 'Process whose parent has terminated'
        };
      default:
        return {
          className: 'process-default',
          icon: <Info size={16} />,
          description: 'Unknown status'
        };
    }
  };

  const config = getStatusConfig(process.status);
  const isRoot = process.pid === 1;

  return (
    <div className="process-container">
      <div
        className={`process-node ${config.className} ${isSelected ? 'selected' : ''} ${isRoot ? 'root-process' : ''}`}
        onClick={() => onClick(process.pid)}
        title={config.description}
      >
        <div className="process-header">
          <div className="process-status">
            {config.icon}
            <span className="status-text">{process.status.toUpperCase()}</span>
          </div>
          {isRoot && <div className="root-badge">ROOT</div>}
        </div>

        <div className="process-info">
          <div className="process-pid">PID {process.pid}</div>
          <div className="process-name">{process.name || `proc_${process.pid}`}</div>
          {process.ppid && (
            <div className="process-parent">Parent: {process.ppid}</div>
          )}
        </div>

        {isSelected && <div className="selection-indicator"></div>}
      </div>

      {children && children.length > 0 && (
        <div className="process-children-container">
          <div className="connection-line-vertical"></div>
          <div className="process-children">
            {children.map((child, index) => (
              <div key={child.props.process.pid} className="process-branch">
                <div className="connection-line-horizontal"></div>
                {child}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const ProcessTree = ({ processes, selectedPid, onProcessSelect }) => {
  const buildTree = (parentPid = null) => {
    return processes
      .filter(p => p.ppid === parentPid)
      .map(process => {
        const children = buildTree(process.pid);
        return (
          <ProcessNode
            key={process.pid}
            process={process}
            isSelected={selectedPid === process.pid}
            onClick={onProcessSelect}
            children={children}
          />
        );
      });
  };

  if (processes.length === 0) {
    return (
      <div className="tree-empty">
        <div className="empty-icon">🌳</div>
        <div className="empty-title">No processes running</div>
        <div className="empty-subtitle">Click "Start Simulation" to begin</div>
      </div>
    );
  }

  return (
    <div className="process-tree">
      <div className="tree-container">
        {buildTree()}
      </div>
    </div>
  );
};

const ControlPanel = ({ 
  processes, 
  selectedPid, 
  onStart, 
  onFork, 
  onZombie, 
  onOrphan, 
  onSleep, 
  onStop 
}) => {
  const selectedProcess = processes.find(p => p.pid === selectedPid);
  
  const canFork = selectedPid && selectedProcess?.status === 'running';
  const canZombie = selectedPid && selectedProcess?.status === 'running';
  const canOrphan = selectedPid && selectedProcess?.pid !== 1 && selectedProcess?.status !== 'orphan';
  const canSleep = selectedPid && selectedProcess?.status === 'running';

  const Button = ({ onClick, disabled, className, children, icon }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`control-btn ${className} ${disabled ? 'disabled' : ''}`}
    >
      {icon}
      <span>{children}</span>
    </button>
  );

  if (processes.length === 0) {
    return (
      <div className="panel">
        <h3 className="panel-title">Process Control</h3>
        <div className="control-single">
          <Button
            onClick={onStart}
            className="btn-start"
            icon={<Play size={16} />}
          >
            Start Simulation
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <h3 className="panel-title">Process Control</h3>
      <div className="control-grid">
        <Button
          onClick={() => canFork && onFork(selectedPid)}
          disabled={!canFork}
          className="btn-fork"
          icon={<GitBranch size={16} />}
        >
          Fork
        </Button>
        
        <Button
          onClick={() => canSleep && onSleep(selectedPid)}
          disabled={!canSleep}
          className="btn-sleep"
          icon={<Clock size={16} />}
        >
          Sleep
        </Button>
        
        <Button
          onClick={() => canZombie && onZombie(selectedPid)}
          disabled={!canZombie}
          className="btn-zombie"
          icon={<Skull size={16} />}
        >
          Zombie
        </Button>
        
        <Button
          onClick={() => canOrphan && onOrphan(selectedPid)}
          disabled={!canOrphan}
          className="btn-orphan"
          icon={<UserX size={16} />}
        >
          Orphan
        </Button>
      </div>
      
      <div className="control-footer">
        <Button
          onClick={onStop}
          className="btn-stop"
          icon={<Square size={16} />}
        >
          Stop Simulation
        </Button>
      </div>
    </div>
  );
};

const InfoPanel = ({ selectedProcess, processes }) => {
  if (!selectedProcess) {
    return (
      <div className="panel">
        <h3 className="panel-title">Process Information</h3>
        <div className="info-empty">
          <Info size={48} />
          <p>Select a process to view details</p>
        </div>
      </div>
    );
  }

  const children = processes.filter(p => p.ppid === selectedProcess.pid);
  const runtime = Math.floor((Date.now() - selectedProcess.createTime) / 1000);

  return (
    <div className="panel">
      <h3 className="panel-title">Process Information</h3>
      <div className="info-details">
        <div className="info-row">
          <span className="info-label">Process ID:</span>
          <span className="info-value">{selectedProcess.pid}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Parent PID:</span>
          <span className="info-value">{selectedProcess.ppid || 'None'}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Status:</span>
          <span className={`info-status status-${selectedProcess.status}`}>
            {selectedProcess.status.toUpperCase()}
          </span>
        </div>
        <div className="info-row">
          <span className="info-label">Children:</span>
          <span className="info-value">{children.length}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Runtime:</span>
          <span className="info-value">{runtime}s</span>
        </div>
      </div>
    </div>
  );
};

const StatusLegend = () => {
  const statuses = [
    { name: 'Running', className: 'legend-running', icon: <Zap size={16} /> },
    { name: 'Sleeping', className: 'legend-sleeping', icon: <Clock size={16} /> },
    { name: 'Stopped', className: 'legend-stopped', icon: <Pause size={16} /> },
    { name: 'Zombie', className: 'legend-zombie', icon: <Skull size={16} /> },
    { name: 'Orphan', className: 'legend-orphan', icon: <UserX size={16} /> },
  ];

  return (
    <div className="panel">
      <h3 className="panel-title">Status Legend</h3>
      <div className="legend-list">
        {statuses.map((status) => (
          <div key={status.name} className="legend-item">
            <div className={`legend-box ${status.className}`}>
              {status.icon}
              <span>{status.name}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const App = () => {
  const [processes, setProcesses] = useState([]);
  const [nextPid, setNextPid] = useState(1);
  const [selectedPid, setSelectedPid] = useState(null);
  const [feedback, setFeedback] = useState('');

  const showFeedback = (message) => {
    setFeedback(message);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleStart = () => {
    const initProcess = { 
      pid: 1, 
      ppid: null, 
      status: 'running', 
      name: 'init',
      createTime: Date.now()
    };
    setProcesses([initProcess]);
    setNextPid(2);
    setSelectedPid(1);
    showFeedback('System initialized with root process (PID 1)');
  };

  const handleFork = (parentPid) => {
    const newProcess = {
      pid: nextPid,
      ppid: parentPid,
      status: 'running',
      name: `child_${nextPid}`,
      createTime: Date.now()
    };
    setProcesses([...processes, newProcess]);
    setNextPid(nextPid + 1);
    setSelectedPid(newProcess.pid);
    showFeedback(`Process ${parentPid} forked, created PID ${newProcess.pid}`);
  };

  const handleSleep = (pid) => {
    setProcesses(processes.map(p =>
      p.pid === pid ? { ...p, status: 'sleeping' } : p
    ));
    showFeedback(`Process ${pid} is now sleeping`);
  };

  const handleZombie = (pid) => {
    setProcesses(processes.map(p =>
      p.pid === pid ? { ...p, status: 'zombie' } : p
    ));
    showFeedback(`Process ${pid} terminated but became a zombie`);
  };

  const handleOrphan = (pid) => {
    const process = processes.find(p => p.pid === pid);
    if (!process || process.pid === 1) return;
    setProcesses(processes.map(p =>
      p.pid === pid ? { ...p, status: 'orphan', ppid: 1 } : p
    ));
    showFeedback(`Process ${pid} orphaned and adopted by init (PID 1)`);
  };

  const handleStop = () => {
    setProcesses([]);
    setNextPid(1);
    setSelectedPid(null);
    showFeedback('Simulation stopped - all processes terminated');
  };

  const selectedProcess = processes.find(p => p.pid === selectedPid);

  return (
    <div className="app">
      {/* Header */}
      <div className="header">
        <div className="header-content">
          <h1 className="header-title">
            🖥️ UNIX Process Simulator
          </h1>
          <p className="header-subtitle">
            Interactive visualization of process lifecycle and relationships
          </p>
        </div>
      </div>

      <div className="main-content">
        {/* Feedback */}
        {feedback && (
          <div className="feedback">
            <Info size={20} />
            <span>{feedback}</span>
          </div>
        )}

        <div className="layout">
          {/* Main Process Tree */}
          <div className="main-panel">
            <div className="main-panel-header">
              <h2 className="main-panel-title">Process Tree</h2>
              <p className="main-panel-subtitle">Click on processes to select and manage them</p>
            </div>
            <ProcessTree
              processes={processes}
              selectedPid={selectedPid}
              onProcessSelect={setSelectedPid}
            />
          </div>

          {/* Side Panel */}
          <div className="side-panel">
            <ControlPanel
              processes={processes}
              selectedPid={selectedPid}
              onStart={handleStart}
              onFork={handleFork}
              onZombie={handleZombie}
              onOrphan={handleOrphan}
              onSleep={handleSleep}
              onStop={handleStop}
            />

            <InfoPanel
              selectedProcess={selectedProcess}
              processes={processes}
            />

            <StatusLegend />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;