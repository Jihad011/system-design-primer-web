import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import { BookOpen, FileText, Settings, Layers, Code, GitBranch, ArrowLeft, Menu, X, Search, Sun, Moon } from 'lucide-react';
import './index.css';

// Import the README dynamically using Vite's raw import
import rootReadme from '../../README.md?raw';

function App() {
  const [content, setContent] = useState('');
  const [activeTab, setActiveTab] = useState('readme');
  const [currentPath, setCurrentPath] = useState(''); // Empty means root
  const [history, setHistory] = useState([]); // To allow going back
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar state
  const [isLightMode, setIsLightMode] = useState(() => {
    return localStorage.getItem('theme') === 'light';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [toc, setToc] = useState([]);

  useEffect(() => {
    if (isLightMode) {
      document.body.classList.add('light-mode');
      localStorage.setItem('theme', 'light');
    } else {
      document.body.classList.remove('light-mode');
      localStorage.setItem('theme', 'dark');
    }
  }, [isLightMode]);

  const extractTOC = (markdown) => {
    if (!markdown) return;
    
    const headingRegex = /^(#{1,4})\s+(.+)$/gm;
    const items = [];
    let match;
    
    // Generate slug matching rehype-slug algorithm
    const slugify = (text) => text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+$/, '');
    
    while ((match = headingRegex.exec(markdown)) !== null) {
      const level = match[1].length;
      const text = match[2].trim();
      items.push({
        level,
        text,
        id: slugify(text)
      });
    }
    setToc(items);
  };

  const loadMarkdown = async (filePath) => {
    try {
      // Use local @fs for dev, and GitHub raw for production hosting
      const baseUrl = import.meta.env.PROD 
        ? 'https://raw.githubusercontent.com/donnemartin/system-design-primer/master/'
        : '/@fs/e:/system-design-primer/';
        
      const url = baseUrl + filePath;
      const response = await fetch(url);
      if (response.ok) {
        const text = await response.text();
        setContent(text);
        extractTOC(text);
        setCurrentPath(filePath);
        window.scrollTo(0, 0);
      } else {
        console.error("Failed to load:", filePath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    // Initial load
    loadMarkdown('README.md');
  }, []);

  const handleLinkClick = (e, href) => {
    if (!href) return;
    
    // External link
    if (href.startsWith('http')) {
      return; 
    }
    
    e.preventDefault();

    // Anchor link on the same page
    if (href.startsWith('#')) {
      // Find element by id or name
      const targetId = href.substring(1);
      const element = document.getElementById(targetId) || document.getElementsByName(targetId)[0];
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    // Local file link
    // Resolve relative path
    let newPath = href;
    const currentDir = currentPath.substring(0, currentPath.lastIndexOf('/') + 1);
    
    if (href.startsWith('./')) {
      newPath = currentDir + href.substring(2);
    } else if (href.startsWith('../')) {
      // simple handling for ../
      const dirParts = currentDir.split('/').filter(Boolean);
      let hrefParts = href.split('/');
      while (hrefParts[0] === '..') {
        hrefParts.shift();
        dirParts.pop();
      }
      newPath = (dirParts.length > 0 ? dirParts.join('/') + '/' : '') + hrefParts.join('/');
    } else if (!href.startsWith('/')) {
      newPath = currentDir + href;
    } else {
      newPath = href.substring(1); // absolute from root
    }
    
    // Remove query params or hashes for the file path if any
    const hashIndex = newPath.indexOf('#');
    let pathWithoutHash = newPath;
    let hash = '';
    if (hashIndex !== -1) {
      pathWithoutHash = newPath.substring(0, hashIndex);
      hash = newPath.substring(hashIndex);
    }

    if (pathWithoutHash.endsWith('.md') || pathWithoutHash.endsWith('.txt') || pathWithoutHash.indexOf('.') === -1) {
      // Assuming no extension means a folder with README.md or just a markdown file
      let finalPath = pathWithoutHash;
      if (pathWithoutHash.indexOf('.') === -1 && !pathWithoutHash.endsWith('/')) {
         finalPath += '/README.md';
      }
      
      setHistory(prev => [...prev, currentPath]);
      loadMarkdown(finalPath).then(() => {
        if (hash) {
          setTimeout(() => {
            const targetId = hash.substring(1);
            const element = document.getElementById(targetId) || document.getElementsByName(targetId)[0];
            if (element) {
              element.scrollIntoView({ behavior: 'smooth' });
            }
          }, 300);
        }
      });
    }
    
    // Close sidebar on mobile when a link is clicked
    setIsSidebarOpen(false);
  };

  const handleBack = () => {
    if (history.length > 0) {
      const prevPath = history[history.length - 1];
      setHistory(history.slice(0, -1));
      loadMarkdown(prevPath);
    }
  };

  return (
    <div className="app-container">
      {/* Mobile Sidebar Overlay */}
      <div 
        className={`sidebar-overlay ${isSidebarOpen ? 'open' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
      ></div>

      {/* Sidebar Navigation */}
      <div className={`sidebar glass-panel ${isSidebarOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div className="logo-container animate-slide-in" style={{ marginBottom: 0 }}>
            <Layers className="logo-icon" size={32} />
            <h1 className="logo-text nav-text" style={{ margin: 0, marginLeft: '0.5rem', background: 'linear-gradient(to right, #38bdf8, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontSize: '1.2rem', fontWeight: 700 }}>System Design</h1>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className="theme-toggle" 
              onClick={() => setIsLightMode(!isLightMode)}
              title="Toggle Theme"
            >
              {isLightMode ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button 
              className="menu-toggle" 
              onClick={() => setIsSidebarOpen(false)}
              style={{ marginRight: 0, padding: 0 }}
            >
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="search-container">
          <Search className="search-icon" />
          <input 
            type="text" 
            className="search-input" 
            placeholder="Search headings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {toc.length > 0 && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, marginBottom: '1.5rem' }}>
            <p className="nav-title" style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600, paddingLeft: '0.5rem', marginBottom: '0.5rem' }}>On this page</p>
            <div className="toc-container" style={{ flex: 1, marginTop: 0, maxHeight: 'calc(100vh - 350px)' }}>
              {toc.filter(item => item.text.toLowerCase().includes(searchQuery.toLowerCase())).map((item, index) => {
                // Highlight matching text
                const highlightText = (text, query) => {
                  if (!query) return text;
                  const parts = text.split(new RegExp(`(${query})`, 'gi'));
                  return parts.map((part, i) => 
                    part.toLowerCase() === query.toLowerCase() 
                      ? <span key={i} className="search-highlight">{part}</span> 
                      : part
                  );
                };
                
                return (
                  <a 
                    key={index} 
                    href={`#${item.id}`} 
                    className={`toc-item toc-level-${item.level}`}
                    onClick={(e) => handleLinkClick(e, `#${item.id}`)}
                    title={item.text}
                  >
                    {highlightText(item.text, searchQuery)}
                  </a>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ marginBottom: '1rem' }}>
          <p className="nav-title" style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600, paddingLeft: '0.5rem', marginBottom: '0.5rem' }}>Navigation</p>
          <button 
            className={`nav-item ${activeTab === 'readme' ? 'active' : ''}`}
            onClick={() => setActiveTab('readme')}
            title="Primer (README)"
          >
            <BookOpen className="nav-icon" /> <span className="nav-text">Primer (README)</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'solutions' ? 'active' : ''}`}
            onClick={() => setActiveTab('solutions')}
            title="Solutions"
          >
            <Code className="nav-icon" /> <span className="nav-text">Solutions</span>
          </button>
          <button 
            className={`nav-item ${activeTab === 'contributing' ? 'active' : ''}`}
            onClick={() => setActiveTab('contributing')}
            title="Contributing"
          >
            <GitBranch className="nav-icon" /> <span className="nav-text">Contributing</span>
          </button>
        </div>
        
        <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
          <button className="nav-item" title="Settings">
            <Settings className="nav-icon" /> <span className="nav-text">Settings</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <header className="animate-fade-in" style={{ marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button 
                className="menu-toggle" 
                onClick={() => setIsSidebarOpen(true)}
              >
                <Menu size={24} />
              </button>
              {history.length > 0 && (
                <button 
                  onClick={handleBack} 
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="Go Back"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <div>
                <p style={{ color: 'var(--primary-color)', fontWeight: 600, marginBottom: '0.25rem' }}>Interactive Documentation</p>
                <h1 style={{ margin: 0, fontSize: '2rem' }}>{currentPath === 'README.md' ? 'The System Design Primer' : currentPath}</h1>
              </div>
            </div>
          </div>
        </header>

        {/* Markdown Renderer */}
        <div className="glass-card animate-fade-in markdown-body">
          {content ? (
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]} 
              rehypePlugins={[rehypeRaw, rehypeSlug]}
              components={{
                img: ({node, ...props}) => {
                  let src = props.src;
                  if (src && !src.startsWith('http') && !src.startsWith('data:')) {
                    // Resolve relative to current dir
                    const currentDir = currentPath.substring(0, currentPath.lastIndexOf('/') + 1);
                    if (src.startsWith('./')) {
                      src = currentDir + src.substring(2);
                    } else if (src.startsWith('../')) {
                      const dirParts = currentDir.split('/').filter(Boolean);
                      let srcParts = src.split('/');
                      while (srcParts[0] === '..') {
                        srcParts.shift();
                        dirParts.pop();
                      }
                      src = (dirParts.length > 0 ? dirParts.join('/') + '/' : '') + srcParts.join('/');
                    } else if (!src.startsWith('/')) {
                      src = currentDir + src;
                    } else {
                      src = src.substring(1);
                    }
                    
                    const baseUrl = import.meta.env.PROD 
                      ? 'https://raw.githubusercontent.com/donnemartin/system-design-primer/master/'
                      : '/@fs/e:/system-design-primer/';
                      
                    src = baseUrl + src;
                  }
                  return <img {...props} src={src} style={{maxWidth: '100%'}} alt={props.alt || ''} />;
                },
                a: ({node, ...props}) => {
                  return <a {...props} onClick={(e) => handleLinkClick(e, props.href)} />;
                }
              }}
            >
              {content}
            </ReactMarkdown>
          ) : (
            <div className="loader-container">
              Loading documentation...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
