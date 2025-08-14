import { useState } from 'react';

// Process node component to display individual processes
const ProcessNode = ({ process, selectedPid, onSelect }) => {
  const isSelected = selectedPid === process.pid;
  
  // Determine node style based on process status
  let statusClass = 'process-running';
  if (process.status === 'zombie') statusClass = 'process-zombie';
  if (process.status === 'orphan') statusClass = 'process-orphan';
  
  return (
    <div 
      className={`process-node ${statusClass} ${isSelected ? 'selected' : ''}`}
      onClick={() => onSelect(process.pid)}
    >
      <div className="process-header">PID {process.pid}</div>
      {process.ppid !== null && <div className="process-ppid">PPID: {process.ppid}</div>}
      <div className="process-status">Status: {process.status}</div>
    </div>
  );
};

// ProcessTree component to display the hierarchy
const ProcessTree = ({ processes, selectedPid, onSelectProcess }) => {
  // Function to recursively build the tree
  const buildTree = (parentPid) => {
    const children = processes.filter(p => p.ppid === parentPid);
    
    if (children.length === 0) {
      return null;
    }
    
    return (
      <ul className="process-children">
        {children.map(child => (
          <li key={child.pid} className="process-branch">
            <ProcessNode 
              process={child} 
              selectedPid={selectedPid} 
              onSelect={onSelectProcess} 
            />
            {buildTree(child.pid)}
          </li>
        ))}
      </ul>
    );
  };
  
  // Find the root process (PID 1)
  const rootProcess = processes.find(p => p.pid === 1);
  
  // If no processes exist yet, return empty tree
  if (!rootProcess) {
    return <div className="process-tree-empty">No processes running</div>;
  }
  
  return (
    <div className="process-tree">
      <div className="tree-root">
        <ProcessNode 
          process={rootProcess} 
          selectedPid={selectedPid} 
          onSelect={onSelectProcess} 
        />
        {buildTree(1)}
      </div>
    </div>
  );
};

// Control panel component for actions
const ControlPanel = ({ 
  hasProcesses, 
  onStart, 
  onFork, 
  onZombie, 
  onOrphan, 
  onStop, 
  selectedPid,
  processes,
  setFeedback
}) => {
  
  // Helper to check if selected process can be made into a zombie
  const canZombie = () => {
    if (!selectedPid) return false;
    const process = processes.find(p => p.pid === selectedPid);
    return process && process.status === 'running';
  };
  
  // Helper to check if selected process can be orphaned
  const canOrphan = () => {
    if (!selectedPid) return false;
    const process = processes.find(p => p.pid === selectedPid);
    // Can't orphan PID 1 or processes that are already orphans
    return process && process.pid !== 1 && process.status !== 'orphan';
  };
  
  return (
    <div className="control-panel">
      {!hasProcesses ? (
        <button onClick={onStart} className="btn btn-start">Start</button>
      ) : (
        <>
          <button 
            onClick={() => {
              if (!selectedPid) {
                setFeedback("Select a process first to fork");
                return;
              }
              onFork(selectedPid);
            }} 
            className="btn"
            disabled={!selectedPid}
          >
            Fork
          </button>
          <button 
            onClick={() => {
              if (!canZombie()) {
                setFeedback("Can't zombie this process");
                return;
              }
              onZombie(selectedPid);
            }} 
            className="btn"
            disabled={!canZombie()}
          >
            Zombie
          </button>
          <button 
            onClick={() => {
              if (!canOrphan()) {
                setFeedback("Can't orphan this process");
                return;
              }
              onOrphan(selectedPid);
            }} 
            className="btn"
            disabled={!canOrphan()}
          >
            Orphan
          </button>
          <button onClick={onStop} className="btn btn-stop">Stop</button>
        </>
      )}
    </div>
  );
};

// Feedback component to show messages
const Feedback = ({ message, onClear }) => {
  if (!message) return null;
  
  // Auto-clear feedback after 3 seconds
  setTimeout(onClear, 3000);
  
  return (
    <div className="feedback">
      {message}
    </div>
  );
};

// Main App component
const App = () => {
  // State for processes
  const [processes, setProcesses] = useState([]);
  // Next available PID
  const [nextPid, setNextPid] = useState(1);
  // Currently selected process
  const [selectedPid, setSelectedPid] = useState(null);
  // Feedback message
  const [feedback, setFeedback] = useState('');
  
  // Start simulation - create root process
  const handleStart = () => {
    setProcesses([{ pid: 1, ppid: null, status: 'running' }]);
    setNextPid(2);
    setSelectedPid(1);
    setFeedback('Root process created (PID 1)');
  };
  
  // Fork a process - create a child under selected parent
  const handleFork = (parentPid) => {
    const newProcess = {
      pid: nextPid,
      ppid: parentPid,
      status: 'running'
    };
    
    setProcesses([...processes, newProcess]);
    setNextPid(nextPid + 1);
    setSelectedPid(newProcess.pid);
    setFeedback(`Created new process with PID ${newProcess.pid}`);
  };
  
  // Mark a process as zombie
  const handleZombie = (pid) => {
    setProcesses(processes.map(p => 
      p.pid === pid ? { ...p, status: 'zombie' } : p
    ));
    setFeedback(`Process ${pid} is now a zombie`);
  };
  
  // Orphan a process - remove its parent
  const handleOrphan = (pid) => {
    const process = processes.find(p => p.pid === pid);
    if (!process || process.pid === 1) return;
    
    const parentId = process.ppid;
    
    // Update the process to be an orphan
    setProcesses(processes.map(p => 
      p.pid === pid ? { ...p, status: 'orphan', ppid: 1 } : p
    ));
    
    setFeedback(`Process ${pid} is now an orphan, adopted by PID 1`);
  };
  
  // Stop/reset the simulation
  const handleStop = () => {
    setProcesses([]);
    setNextPid(1);
    setSelectedPid(null);
    setFeedback('Simulation stopped');
  };
  
  // Clear feedback message
  const clearFeedback = () => {
    setFeedback('');
  };
  
  return (
    <div className="app">
      <h1>UNIX Process Simulator</h1>
      
      <div className="simulator">
        <div className="left-panel">
          <ProcessTree 
            processes={processes} 
            selectedPid={selectedPid} 
            onSelectProcess={setSelectedPid} 
          />
        </div>
        
        <div className="right-panel">
          <div className="info-panel">
            <h3>Process Information</h3>
            {selectedPid ? (
              (() => {
                const proc = processes.find(p => p.pid === selectedPid);
                return (
                  <div className="process-details">
                    <div>PID: {proc.pid}</div>
                    <div>PPID: {proc.ppid !== null ? proc.ppid : 'None'}</div>
                    <div>Status: {proc.status}</div>
                  </div>
                );
              })()
            ) : (
              <div className="no-selection">No process selected</div>
            )}
          </div>
          
          <ControlPanel 
            hasProcesses={processes.length > 0}
            onStart={handleStart}
            onFork={handleFork}
            onZombie={handleZombie}
            onOrphan={handleOrphan}
            onStop={handleStop}
            selectedPid={selectedPid}
            processes={processes}
            setFeedback={setFeedback}
          />
          
          <Feedback message={feedback} onClear={clearFeedback} />
          
          <div className="legend">
            <h3>Legend</h3>
            <div className="legend-item">
              <div className="legend-box process-running"></div>
              <span>Running</span>
            </div>
            <div className="legend-item">
              <div className="legend-box process-zombie"></div>
              <span>Zombie</span>
            </div>
            <div className="legend-item">
              <div className="legend-box process-orphan"></div>
              <span>Orphan</span>
            </div>
          </div>
        </div>
      </div>
      
      <style jsx>{`
        
        /* Global styles */
        .app {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }
        
        h1 {
          text-align: center;
          color: #333;
        }
        
        /* Simulator layout */
        .simulator {
          display: flex;
          gap: 20px;
          margin-top: 20px;
        }
        
        .left-panel {
          flex: 3;
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 15px;
          min-height: 500px;
          overflow: auto;
        }
        
        .right-panel {
          flex: 2;
          display: flex;
          flex-direction: column;
          gap: 15px;
        }
        
        /* Process tree styling */
        .process-tree {
          overflow: auto;
        }
        
        .process-tree-empty {
          color: #999;
          font-style: italic;
          text-align: center;
          padding: 40px 0;
        }
        
        .tree-root {
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        
        .process-children {
          list-style: none;
          padding: 0;
          margin: 0;
          margin-top: 20px;
          display: flex;
          gap: 20px;
        }
        
        .process-branch {
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
        }
        
        .process-branch::before {
          content: '';
          position: absolute;
          top: -10px;
          height: 10px;
          width: 1px;
          background-color: #999;
        }
        
        /* Process node styling */
        .process-node {
          border: 2px solid #3498db;
          border-radius: 8px;
          padding: 10px;
          min-width: 120px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .process-node:hover {
          transform: scale(1.05);
        }
        
        .process-node.selected {
          box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.5);
        }
        
        .process-header {
          font-weight: bold;
          margin-bottom: 5px;
        }
        
        /* Process status styling */
        .process-running {
          background-color: #eafaf1;
          border-color: #2ecc71;
        }
        
        .process-zombie {
          background-color: #f5f5f5;
          border-color: #95a5a6;
          opacity: 0.8;
        }
        
        .process-orphan {
          background-color: #fff9e6;
          border-color: #f39c12;
          border-style: dashed;
        }
        
        /* Control panel */
        .control-panel {
          display: flex;
          gap: 8px;
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 15px;
        }
        
        .btn {
          padding: 8px 16px;
          background-color: #3498db;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: 600;
          flex: 1;
          transition: background-color 0.2s;
        }
        
        .btn:hover {
          background-color: #2980b9;
        }
        
        .btn:disabled {
          background-color: #bdc3c7;
          cursor: not-allowed;
        }
        
        .btn-start {
          background-color: #2ecc71;
        }
        
        .btn-start:hover {
          background-color: #27ae60;
        }
        
        .btn-stop {
          background-color: #e74c3c;
        }
        
        .btn-stop:hover {
          background-color: #c0392b;
        }
        
        /* Feedback message */
        .feedback {
          padding: 10px;
          background-color: #f8f9fa;
          border-left: 4px solid #3498db;
          border-radius: 4px;
        }
        
        /* Info panel and legend */
        .info-panel, .legend {
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 15px;
        }
        
        .info-panel h3, .legend h3 {
          margin-top: 0;
          border-bottom: 1px solid #eee;
          padding-bottom: 8px;
          margin-bottom: 12px;
        }
        
        .process-details {
          line-height: 1.6;
        }
        
        .no-selection {
          color: #999;
          font-style: italic;
        }
        
        .legend-item {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
        }
        
        .legend-box {
          width: 20px;
          height: 20px;
          margin-right: 10px;
          border-radius: 4px;
        }
        
        /* Responsive design */
        @media (max-width: 768px) {
          .simulator {
            flex-direction: column;
          }
          
          .left-panel, .right-panel {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default App;