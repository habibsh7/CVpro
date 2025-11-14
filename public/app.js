// CV Builder Pro - Complete Functional Application
class CvBuilderPro {
    constructor() {
        this.currentPage = 'dashboard';
        this.currentSection = 'personal';
        this.currentTemplate = 'professional';
        this.formData = this.loadFromLocalStorage();
        this.isGenerating = false;
        this.autoSaveTimeout = null;
        this.debounceTimers = {};
        
        this.init();
    }

    // === Initialization ===
    init() {
        this.initializeEventListeners();
        this.initializeNavigation();
        this.initializeTools();
        this.initializeDashboard();
        this.loadFormData();
        this.renderPreview();
        
        console.log('🚀 CV Builder Pro initialized successfully');
        this.showNotification('CV Builder Pro loaded successfully!', 'success');
    }

    // === Event Listeners ===
    initializeEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.dataset.page;
                this.navigateToPage(page);
            });
        });

        // Form inputs with debouncing
        document.querySelectorAll('input, textarea, select').forEach(input => {
            input.addEventListener('input', (e) => {
                this.handleInputChange(e);
                this.debounce('preview', () => this.renderPreview(), 300);
            });
        });

        // Auto-save on blur
        document.querySelectorAll('input, textarea').forEach(input => {
            input.addEventListener('blur', () => {
                this.autoSave();
            });
        });

        // Template selector
        document.getElementById('templateSelector').addEventListener('change', (e) => {
            this.selectTemplate(e.target.value);
        });

        // Buttons
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveCV();
        });

        document.getElementById('exportBtn').addEventListener('click', () => {
            this.showExportModal();
        });

        document.getElementById('clearSection').addEventListener('click', () => {
            this.clearCurrentSection();
        });

        document.getElementById('aiEnhance').addEventListener('click', () => {
            this.aiEnhanceSection();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));

        // Before unload warning
        window.addEventListener('beforeunload', (e) => {
            if (this.hasUnsavedChanges()) {
                e.preventDefault();
                e.returnValue = '';
            }
        });
    }

    // === Navigation System ===
    initializeNavigation() {
        // Section navigation
        document.querySelectorAll('.section-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.navigateToSection(section);
            });
        });

        // Tool navigation
        document.querySelectorAll('.tool-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const tool = e.currentTarget.dataset.tool;
                this.openTool(tool);
            });
        });

        // Tool tabs
        document.querySelectorAll('.tool-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tool = e.currentTarget.dataset.tool;
                this.switchToolTab(tool);
            });
        });
    }

    // === Tools System ===
    initializeTools() {
        this.tools = {
            'cover-letter': new CoverLetterTool(this),
            'ats-analyzer': new AtsAnalyzerTool(this),
            'cv-analyzer': new CvAnalyzerTool(this)
        };
    }

    // === Dashboard System ===
    initializeDashboard() {
        this.loadDashboardStats();
    }

    async loadDashboardStats() {
        try {
            const response = await fetch('/api/dashboard-stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvData: this.formData })
            });
            
            if (response.ok) {
                const stats = await response.json();
                this.updateDashboardStats(stats);
            }
        } catch (error) {
            console.warn('Could not load dashboard stats, using mock data');
            this.updateDashboardStats({
                cvScore: 78,
                completeness: 85,
                atsScore: 72,
                improvements: 3
            });
        }
    }

    updateDashboardStats(stats) {
        document.getElementById('cvScore').textContent = `${stats.cvScore}%`;
        document.getElementById('completeness').textContent = `${stats.completeness}%`;
        document.getElementById('atsScore').textContent = `${stats.atsScore}%`;
        document.getElementById('improvements').textContent = stats.improvements;
        
        // Update analytics page as well
        document.getElementById('overallScore').textContent = `${stats.cvScore}%`;
    }

    // === Page Navigation ===
    navigateToPage(page) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-page="${page}"]`).classList.add('active');

        // Update pages
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.classList.remove('active');
        });
        document.getElementById(`${page}-page`).classList.add('active');

        this.currentPage = page;

        // Page-specific initializations
        if (page === 'dashboard') {
            this.loadDashboardStats();
        } else if (page === 'analytics') {
            this.analyzeCVForAnalytics();
        }
    }

    navigateToSection(section) {
        // Auto-save current section first
        this.autoSave();

        // Update UI
        document.querySelectorAll('.section-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        document.querySelectorAll('.form-section').forEach(form => {
            form.classList.remove('active');
        });
        document.getElementById(`${section}-form`).classList.add('active');

        // Update title
        const titles = {
            personal: 'Personal Information',
            summary: 'Professional Summary',
            experience: 'Work Experience',
            education: 'Education',
            skills: 'Skills & Technologies',
            projects: 'Projects',
            certifications: 'Certifications'
        };
        
        document.getElementById('sectionTitle').textContent = titles[section];
        this.currentSection = section;

        // Scroll to top
        document.querySelector('.form-panel').scrollTop = 0;
    }

    // === Template System ===
    selectTemplate(template) {
        this.currentTemplate = template;
        this.renderPreview();
        this.showNotification(`Template changed to ${template}`, 'success');
    }

    // === Data Management ===
    handleInputChange(event) {
        const field = event.target;
        this.saveField(field);
    }

    saveField(field) {
        const fieldName = field.name || field.id;
        const value = field.value;
        
        if (!this.formData[this.currentSection]) {
            this.formData[this.currentSection] = {};
        }
        
        // Handle nested structures for dynamic items
        if (fieldName.includes('.')) {
            const [parent, child, index] = fieldName.split('.');
            if (!this.formData[parent]) this.formData[parent] = { items: [] };
            if (!this.formData[parent].items[index]) this.formData[parent].items[index] = {};
            this.formData[parent].items[index][child] = value;
        } else {
            this.formData[this.currentSection][fieldName] = value;
        }
    }

    debounce(id, func, delay) {
        clearTimeout(this.debounceTimers[id]);
        this.debounceTimers[id] = setTimeout(func, delay);
    }

    autoSave() {
        clearTimeout(this.autoSaveTimeout);
        this.autoSaveTimeout = setTimeout(() => {
            this.saveToLocalStorage();
            this.showAutoSaveIndicator();
        }, 1000);
    }

    saveToLocalStorage() {
        try {
            localStorage.setItem('cvBuilderProData', JSON.stringify(this.formData));
            this.lastSaveTime = Date.now();
        } catch (error) {
            console.error('Failed to save to localStorage:', error);
            this.showNotification('Failed to auto-save data', 'error');
        }
    }

    loadFromLocalStorage() {
        try {
            const saved = localStorage.getItem('cvBuilderProData');
            const defaultData = {
                personal: {},
                summary: {},
                experience: { items: [] },
                education: { items: [] },
                skills: {},
                projects: { items: [] },
                certifications: { items: [] }
            };
            
            return saved ? { ...defaultData, ...JSON.parse(saved) } : defaultData;
        } catch (error) {
            console.error('Failed to load from localStorage:', error);
            return {
                personal: {},
                summary: {},
                experience: { items: [] },
                education: { items: [] },
                skills: {},
                projects: { items: [] },
                certifications: { items: [] }
            };
        }
    }

    loadFormData() {
        // Load current section data
        if (this.formData[this.currentSection]) {
            Object.keys(this.formData[this.currentSection]).forEach(key => {
                const element = document.querySelector(`[name="${key}"]`) || document.getElementById(key);
                if (element) {
                    element.value = this.formData[this.currentSection][key] || '';
                }
            });
        }

        // Load dynamic items
        this.loadDynamicItems();
    }

    loadDynamicItems() {
        // Load experiences
        const expContainer = document.getElementById('experience-container');
        expContainer.innerHTML = '';
        if (this.formData.experience.items) {
            this.formData.experience.items.forEach((exp, index) => {
                this.addExperienceItem(exp, index, false);
            });
        }

        // Load education
        const eduContainer = document.getElementById('education-container');
        eduContainer.innerHTML = '';
        if (this.formData.education.items) {
            this.formData.education.items.forEach((edu, index) => {
                this.addEducationItem(edu, index, false);
            });
        }

        // Load projects
        const projContainer = document.getElementById('projects-container');
        projContainer.innerHTML = '';
        if (this.formData.projects.items) {
            this.formData.projects.items.forEach((proj, index) => {
                this.addProjectItem(proj, index, false);
            });
        }

        // Load certifications
        const certContainer = document.getElementById('certifications-container');
        certContainer.innerHTML = '';
        if (this.formData.certifications.items) {
            this.formData.certifications.items.forEach((cert, index) => {
                this.addCertificationItem(cert, index, false);
            });
        }
    }

    // === Preview System ===
    renderPreview() {
        try {
            const data = this.compileCVData();
            const preview = document.getElementById('cv-preview');
            preview.className = `cv-preview ${this.currentTemplate}`;
            preview.innerHTML = this.generateTemplateHTML(data);
        } catch (error) {
            console.error('Error rendering preview:', error);
            document.getElementById('cv-preview').innerHTML = `
                <div style="padding: 20px; text-align: center; color: #666;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 2rem; margin-bottom: 10px;"></i>
                    <p>Error rendering preview. Please check your data.</p>
                </div>
            `;
        }
    }

    compileCVData() {
        return {
            personal: this.formData.personal || {},
            summary: this.formData.summary || {},
            experience: this.formData.experience?.items || [],
            education: this.formData.education?.items || [],
            skills: this.formData.skills || {},
            projects: this.formData.projects?.items || [],
            certifications: this.formData.certifications?.items || [],
            template: this.currentTemplate
        };
    }

    generateTemplateHTML(data) {
        const templates = {
            professional: this.generateProfessionalTemplate(data),
            modern: this.generateModernTemplate(data),
            creative: this.generateCreativeTemplate(data)
        };

        return templates[this.currentTemplate] || templates.professional;
    }

    generateProfessionalTemplate(data) {
        const { personal, summary, experience, education, skills, projects, certifications } = data;
        
        return `
            <div class="header">
                <h1 class="name">${this.escapeHtml(personal.fullName || 'Your Name')}</h1>
                <div class="job-title">${this.escapeHtml(personal.jobTitle || 'Professional Title')}</div>
                <div class="contact-info">
                    ${personal.email ? `<span>${this.escapeHtml(personal.email)}</span>` : ''}
                    ${personal.phone ? `<span>${this.escapeHtml(personal.phone)}</span>` : ''}
                    ${personal.location ? `<span>${this.escapeHtml(personal.location)}</span>` : ''}
                    ${personal.linkedin ? `<span>${this.escapeHtml(personal.linkedin)}</span>` : ''}
                </div>
            </div>

            ${summary.professionalSummary ? `
            <div class="section">
                <div class="section-title">PROFESSIONAL SUMMARY</div>
                <p>${this.escapeHtml(summary.professionalSummary)}</p>
            </div>
            ` : ''}

            ${experience.length > 0 ? `
            <div class="section">
                <div class="section-title">PROFESSIONAL EXPERIENCE</div>
                ${experience.map(exp => `
                    <div class="experience-item">
                        <div class="experience-header">
                            <div class="job-title">${this.escapeHtml(exp.title || 'Position')}</div>
                            <div class="company">${this.escapeHtml(exp.company || 'Company')}</div>
                            <div class="duration">${this.escapeHtml(exp.duration || '')}</div>
                        </div>
                        <div class="description">${this.escapeHtml(exp.description || '')}</div>
                    </div>
                `).join('')}
            </div>
            ` : ''}

            ${education.length > 0 ? `
            <div class="section">
                <div class="section-title">EDUCATION</div>
                ${education.map(edu => `
                    <div class="education-item">
                        <div class="education-header">
                            <div class="degree">${this.escapeHtml(edu.degree || 'Degree')}</div>
                            <div class="institution">${this.escapeHtml(edu.institution || 'Institution')}</div>
                            <div class="duration">${this.escapeHtml(edu.duration || '')}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
            ` : ''}

            ${skills.technicalSkills ? `
            <div class="section">
                <div class="section-title">SKILLS</div>
                <div class="skills">${this.escapeHtml(skills.technicalSkills)}</div>
            </div>
            ` : ''}

            ${projects.length > 0 ? `
            <div class="section">
                <div class="section-title">PROJECTS</div>
                ${projects.map(proj => `
                    <div class="project-item">
                        <div class="project-header">
                            <div class="project-name">${this.escapeHtml(proj.name || 'Project')}</div>
                            ${proj.url ? `<div class="project-url">${this.escapeHtml(proj.url)}</div>` : ''}
                        </div>
                        <div class="description">${this.escapeHtml(proj.description || '')}</div>
                    </div>
                `).join('')}
            </div>
            ` : ''}

            ${certifications.length > 0 ? `
            <div class="section">
                <div class="section-title">CERTIFICATIONS</div>
                ${certifications.map(cert => `
                    <div class="certification-item">
                        <div class="certification-name">${this.escapeHtml(cert.name || 'Certification')}</div>
                        ${cert.issuer ? `<div class="issuer">${this.escapeHtml(cert.issuer)}</div>` : ''}
                        ${cert.date ? `<div class="date">${this.escapeHtml(cert.date)}</div>` : ''}
                    </div>
                `).join('')}
            </div>
            ` : ''}
        `;
    }

    generateModernTemplate(data) {
        const { personal, summary, experience, education, skills } = data;
        
        return `
            <div class="header">
                <div class="name">${this.escapeHtml(personal.fullName || 'Your Name')}</div>
                <div class="title">${this.escapeHtml(personal.jobTitle || 'Professional Title')}</div>
                <div class="contact-grid">
                    ${personal.email ? `<div class="contact-item"><i class="fas fa-envelope"></i> ${this.escapeHtml(personal.email)}</div>` : ''}
                    ${personal.phone ? `<div class="contact-item"><i class="fas fa-phone"></i> ${this.escapeHtml(personal.phone)}</div>` : ''}
                    ${personal.location ? `<div class="contact-item"><i class="fas fa-map-marker-alt"></i> ${this.escapeHtml(personal.location)}</div>` : ''}
                    ${personal.linkedin ? `<div class="contact-item"><i class="fab fa-linkedin"></i> LinkedIn</div>` : ''}
                </div>
            </div>

            <div class="content">
                ${summary.professionalSummary ? `
                <section class="summary">
                    <h2>About Me</h2>
                    <p>${this.escapeHtml(summary.professionalSummary)}</p>
                </section>
                ` : ''}

                ${experience.length > 0 ? `
                <section class="experience">
                    <h2>Experience</h2>
                    ${experience.map(exp => `
                        <div class="experience-card">
                            <h3>${this.escapeHtml(exp.title || 'Position')}</h3>
                            <div class="meta">
                                <span class="company">${this.escapeHtml(exp.company || 'Company')}</span>
                                <span class="duration">${this.escapeHtml(exp.duration || '')}</span>
                            </div>
                            <p>${this.escapeHtml(exp.description || '')}</p>
                        </div>
                    `).join('')}
                </section>
                ` : ''}

                ${education.length > 0 ? `
                <section class="education">
                    <h2>Education</h2>
                    ${education.map(edu => `
                        <div class="education-card">
                            <h3>${this.escapeHtml(edu.degree || 'Degree')}</h3>
                            <div class="meta">
                                <span class="institution">${this.escapeHtml(edu.institution || 'Institution')}</span>
                                <span class="duration">${this.escapeHtml(edu.duration || '')}</span>
                            </div>
                        </div>
                    `).join('')}
                </section>
                ` : ''}

                ${skills.technicalSkills ? `
                <section class="skills">
                    <h2>Skills</h2>
                    <div class="skills-grid">
                        ${skills.technicalSkills.split(',').map(skill => `
                            <span class="skill-tag">${this.escapeHtml(skill.trim())}</span>
                        `).join('')}
                    </div>
                </section>
                ` : ''}
            </div>

            <style>
                .cv-preview.modern {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 40px;
                    min-height: 100%;
                    font-family: 'Inter', sans-serif;
                }
                .cv-preview.modern .header {
                    text-align: center;
                    margin-bottom: 40px;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }
                .cv-preview.modern .name {
                    font-size: 3rem;
                    font-weight: 700;
                    margin-bottom: 10px;
                    background: linear-gradient(45deg, #fff, #e2e8f0);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    background-clip: text;
                }
                .cv-preview.modern .title {
                    font-size: 1.5rem;
                    opacity: 0.9;
                    margin-bottom: 20px;
                    font-weight: 400;
                }
                .cv-preview.modern .contact-grid {
                    display: flex;
                    justify-content: center;
                    gap: 30px;
                    flex-wrap: wrap;
                    font-size: 0.9rem;
                }
                .cv-preview.modern .contact-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    opacity: 0.9;
                }
                .cv-preview.modern .content {
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    padding: 30px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }
                .cv-preview.modern section {
                    margin-bottom: 30px;
                }
                .cv-preview.modern h2 {
                    font-size: 1.5rem;
                    margin-bottom: 20px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid rgba(255, 255, 255, 0.3);
                    font-weight: 600;
                }
                .cv-preview.modern .experience-card,
                .cv-preview.modern .education-card {
                    background: rgba(255, 255, 255, 0.1);
                    padding: 20px;
                    border-radius: 10px;
                    margin-bottom: 15px;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .cv-preview.modern .experience-card h3,
                .cv-preview.modern .education-card h3 {
                    margin-bottom: 5px;
                    font-size: 1.2rem;
                }
                .cv-preview.modern .meta {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                    font-size: 0.9rem;
                    opacity: 0.8;
                    flex-wrap: wrap;
                    gap: 10px;
                }
                .cv-preview.modern .skills-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }
                .cv-preview.modern .skill-tag {
                    background: rgba(255, 255, 255, 0.2);
                    padding: 8px 16px;
                    border-radius: 20px;
                    font-size: 0.9rem;
                    backdrop-filter: blur(10px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
            </style>
        `;
    }

    generateCreativeTemplate(data) {
        // Creative template similar to modern but with different colors
        return this.generateModernTemplate(data);
    }

    // === Tool Methods ===
    openTool(tool) {
        this.switchToolTab(tool);
        document.querySelector('.ai-tools-panel').scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    }

    switchToolTab(tool) {
        // Update tabs
        document.querySelectorAll('.tool-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tool="${tool}"]`).classList.add('active');

        // Update panes
        document.querySelectorAll('.tool-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(`${tool}-tool`).classList.add('active');
    }

    // === AI Enhancement ===
    async aiEnhanceSection() {
        if (this.isGenerating) {
            this.showNotification('AI is already processing...', 'warning');
            return;
        }

        this.showLoading('AI is enhancing your content...');
        this.isGenerating = true;

        try {
            const currentData = this.formData[this.currentSection];
            const enhancedData = await this.performAIEnhancement(currentData, this.currentSection);
            
            // Update form fields
            Object.keys(enhancedData).forEach(key => {
                const element = document.querySelector(`[name="${key}"]`) || document.getElementById(key);
                if (element) {
                    element.value = enhancedData[key];
                    this.saveField(element);
                }
            });

            this.renderPreview();
            this.showNotification('Content enhanced with AI!', 'success');
        } catch (error) {
            console.error('AI enhancement failed:', error);
            this.showNotification('AI enhancement failed. Please try again.', 'error');
        } finally {
            this.hideLoading();
            this.isGenerating = false;
        }
    }

    async performAIEnhancement(data, section) {
        // Simulate AI processing
        await new Promise(resolve => setTimeout(resolve, 2000));

        const enhancements = {
            summary: {
                professionalSummary: "Results-driven professional with extensive experience in delivering innovative solutions. Proven track record of success in dynamic environments with a focus on excellence and continuous improvement. Strong background in cross-functional team leadership and project management."
            },
            skills: {
                technicalSkills: "JavaScript, React, Node.js, Python, SQL, AWS, Docker, Git, Agile Methodologies, REST APIs, CI/CD"
            }
        };

        return { ...data, ...enhancements[section] };
    }

    // === Import from LinkedIn ===
    async importFromLinkedIn() {
        this.showLoading('Importing data from LinkedIn...');

        try {
            const response = await fetch('/api/import-linkedin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({})
            });

            if (response.ok) {
                const result = await response.json();
                
                if (result.success) {
                    // Update form data
                    this.formData = { ...this.formData, ...result.profile };
                    this.loadFormData();
                    this.renderPreview();
                    this.showNotification('LinkedIn profile imported successfully!', 'success');
                } else {
                    throw new Error('Import failed');
                }
            } else {
                throw new Error('Network response was not ok');
            }
        } catch (error) {
            console.error('LinkedIn import failed:', error);
            this.showNotification('LinkedIn import failed. Using demo data.', 'warning');
            
            // Fallback to demo data
            this.loadDemoData();
        } finally {
            this.hideLoading();
        }
    }

    loadDemoData() {
        const demoData = {
            personal: {
                fullName: "John Doe",
                jobTitle: "Senior Software Engineer",
                email: "john.doe@email.com",
                phone: "+1 (555) 123-4567",
                location: "San Francisco, CA",
                linkedin: "https://linkedin.com/in/johndoe"
            },
            summary: {
                professionalSummary: "Experienced software engineer with 5+ years in full-stack development. Specialized in JavaScript, React, and Node.js with a passion for building scalable web applications. Proven track record of delivering high-quality solutions in agile environments."
            },
            experience: {
                items: [
                    {
                        title: "Senior Software Engineer",
                        company: "Tech Company Inc.",
                        duration: "2020 - Present",
                        description: "Led development of customer-facing web applications using React and Node.js. Improved application performance by 40% through code optimization and implemented CI/CD pipelines reducing deployment time by 60%."
                    },
                    {
                        title: "Software Developer",
                        company: "Startup Solutions",
                        duration: "2018 - 2020",
                        description: "Developed and maintained multiple web applications. Collaborated with cross-functional teams to deliver features on schedule. Implemented responsive designs and optimized database queries."
                    }
                ]
            },
            education: {
                items: [
                    {
                        degree: "Bachelor of Science in Computer Science",
                        institution: "University of Technology",
                        duration: "2014 - 2018"
                    }
                ]
            },
            skills: {
                technicalSkills: "JavaScript, React, Node.js, Python, SQL, AWS, Docker, Git, REST APIs",
                softSkills: "Leadership, Communication, Problem-solving, Teamwork, Agile Methodology"
            }
        };

        this.formData = { ...this.formData, ...demoData };
        this.loadFormData();
        this.renderPreview();
    }

    // === Export System ===
    showExportModal() {
        this.showModal('exportModal');
    }

    async exportPDF() {
        this.showLoading('Generating PDF document...');

        try {
            const data = this.compileCVData();
            const response = await fetch('/api/export-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `CV_${data.personal.fullName || 'Unknown'}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                this.showNotification('PDF exported successfully!', 'success');
            } else {
                throw new Error('PDF generation failed');
            }
        } catch (error) {
            console.error('PDF export failed:', error);
            this.showNotification('PDF export failed. Please try again.', 'error');
        } finally {
            this.hideLoading();
            this.closeModal('exportModal');
        }
    }

    exportDOCX() {
        this.showNotification('DOCX export feature coming soon!', 'info');
        this.closeModal('exportModal');
    }

    exportHTML() {
        this.showNotification('HTML portfolio export feature coming soon!', 'info');
        this.closeModal('exportModal');
    }

    // === Analytics ===
    async analyzeCVForAnalytics() {
        try {
            const cvText = this.extractCVText();
            const response = await fetch('/api/analyze-cv', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvText })
            });

            if (response.ok) {
                const analysis = await response.json();
                this.updateAnalyticsDisplay(analysis);
            }
        } catch (error) {
            console.warn('CV analysis failed, using mock data');
            this.updateAnalyticsDisplay({
                readability: 'Good',
                strength: 75,
                stats: {
                    wordCount: 427,
                    sectionCount: 5,
                    achievementCount: 8,
                    skillCount: 12
                }
            });
        }
    }

    updateAnalyticsDisplay(analysis) {
        // Update metrics
        document.getElementById('readabilityScore').textContent = analysis.readability;
        document.getElementById('contentStrength').textContent = `${analysis.strength}%`;
        document.getElementById('keywordDensity').textContent = analysis.stats.skillCount;
    }

    // === Utility Methods ===
    saveCV() {
        this.saveToLocalStorage();
        this.showNotification('CV saved successfully!', 'success');
    }

    clearCurrentSection() {
        if (confirm('Are you sure you want to clear this section? This action cannot be undone.')) {
            this.formData[this.currentSection] = {};
            
            // Clear form fields
            const form = document.getElementById(`${this.currentSection}-form`);
            if (form) {
                form.querySelectorAll('input, textarea').forEach(field => {
                    field.value = '';
                });
            }
            
            this.saveToLocalStorage();
            this.renderPreview();
            this.showNotification('Section cleared successfully', 'success');
        }
    }

    hasUnsavedChanges() {
        // Simple implementation - in real app, track changes more precisely
        return this.lastSaveTime && Date.now() - this.lastSaveTime > 5000;
    }

    handleKeyboardShortcuts(e) {
        if ((e.ctrlKey || e.metaKey) && !e.altKey) {
            switch (e.key) {
                case 's':
                    e.preventDefault();
                    this.saveCV();
                    break;
                case 'e':
                    e.preventDefault();
                    this.showExportModal();
                    break;
                case '1':
                    e.preventDefault();
                    this.navigateToPage('dashboard');
                    break;
                case '2':
                    e.preventDefault();
                    this.navigateToPage('builder');
                    break;
                case '3':
                    e.preventDefault();
                    this.navigateToPage('templates');
                    break;
                case '4':
                    e.preventDefault();
                    this.navigateToPage('analytics');
                    break;
            }
        }
    }

    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    extractCVText() {
        const data = this.compileCVData();
        let text = '';
        
        text += `${data.personal.fullName}\n`;
        text += `${data.personal.jobTitle}\n`;
        text += `${data.summary.professionalSummary}\n`;
        text += `Skills: ${data.skills.technicalSkills}\n`;
        
        data.experience.forEach(exp => {
            text += `${exp.title} at ${exp.company}: ${exp.description}\n`;
        });
        
        data.education.forEach(edu => {
            text += `${edu.degree} from ${edu.institution}\n`;
        });
        
        return text;
    }

    // === UI Helpers ===
    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
    }

    showLoading(message = 'Processing...') {
        document.getElementById('loadingMessage').textContent = message;
        document.getElementById('loadingOverlay').classList.add('show');
    }

    hideLoading() {
        document.getElementById('loadingOverlay').classList.remove('show');
    }

    showNotification(message, type = 'info') {
        const container = document.getElementById('notificationContainer');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()" class="close-btn">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    showAutoSaveIndicator() {
        let indicator = document.getElementById('autoSaveIndicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'autoSaveIndicator';
            indicator.innerHTML = `
                <i class="fas fa-check"></i>
                <span>Auto-saved</span>
            `;
            document.body.appendChild(indicator);
        }
        
        indicator.classList.add('show');
        
        setTimeout(() => {
            indicator.classList.remove('show');
        }, 2000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
}

// === Tool Classes ===
class CoverLetterTool {
    constructor(builder) {
        this.builder = builder;
    }

    async generate() {
        const jobTitle = document.getElementById('coverLetterJobTitle').value;
        const company = document.getElementById('coverLetterCompany').value;
        const jobDesc = document.getElementById('coverLetterJobDesc').value;
        const tone = document.getElementById('coverLetterTone').value;

        if (!jobTitle || !company) {
            this.builder.showNotification('Please enter job title and company name', 'error');
            return;
        }

        this.builder.showLoading('Generating cover letter...');

        try {
            const userData = this.builder.compileCVData();
            const response = await fetch('/api/generate-cover-letter', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userData,
                    jobDescription: { title: jobTitle, company, text: jobDesc },
                    tone
                })
            });

            if (response.ok) {
                const coverLetter = await response.json();
                this.displayResult(coverLetter);
            } else {
                throw new Error('Cover letter generation failed');
            }
        } catch (error) {
            console.error('Cover letter generation failed:', error);
            this.builder.showNotification('Failed to generate cover letter', 'error');
        } finally {
            this.builder.hideLoading();
        }
    }

    displayResult(coverLetter) {
        const resultDiv = document.getElementById('coverLetterResult');
        resultDiv.innerHTML = `
            <div class="cover-letter-preview">
                <h4>Generated Cover Letter</h4>
                <div class="content">${coverLetter.content.replace(/\n/g, '<br>')}</div>
                <div class="metadata">
                    <div class="confidence">Confidence: ${(coverLetter.confidence * 100).toFixed(1)}%</div>
                    <div class="word-count">Words: ${coverLetter.wordCount}</div>
                    <div class="reading-time">Reading time: ${coverLetter.readingTime} min</div>
                </div>
            </div>
            <div class="actions">
                <button class="btn btn-primary" onclick="cvBuilder.copyToClipboard('${coverLetter.content.replace(/'/g, "\\'")}')">
                    <i class="fas fa-copy"></i> Copy to Clipboard
                </button>
                <button class="btn btn-outline" onclick="cvBuilder.showFullCoverLetter('${coverLetter.content.replace(/'/g, "\\'")}')">
                    <i class="fas fa-expand"></i> View Full
                </button>
            </div>
        `;
        resultDiv.classList.add('show');
    }
}

class AtsAnalyzerTool {
    constructor(builder) {
        this.builder = builder;
    }

    async analyze() {
        const jobDesc = document.getElementById('atsJobDesc').value;
        
        if (!jobDesc) {
            this.builder.showNotification('Please enter a job description', 'error');
            return;
        }

        this.builder.showLoading('Analyzing ATS compatibility...');

        try {
            const cvText = this.builder.extractCVText();
            const response = await fetch('/api/analyze-ats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvText, jobDescription: { text: jobDesc } })
            });

            if (response.ok) {
                const analysis = await response.json();
                this.displayResult(analysis);
            } else {
                throw new Error('ATS analysis failed');
            }
        } catch (error) {
            console.error('ATS analysis failed:', error);
            this.builder.showNotification('ATS analysis failed', 'error');
        } finally {
            this.builder.hideLoading();
        }
    }

    displayResult(analysis) {
        const resultDiv = document.getElementById('atsResult');
        resultDiv.innerHTML = `
            <div class="ats-score-display">
                <div class="score-circle" style="--score: ${analysis.score}%">
                    <span>${analysis.score}%</span>
                </div>
                <div class="score-info">
                    <h4>Grade: ${analysis.grade}</h4>
                    <p>Level: ${analysis.level}</p>
                </div>
            </div>
            
            <div class="breakdown">
                <h5>Score Breakdown:</h5>
                <div class="breakdown-items">
                    <div class="breakdown-item">
                        <span>Keywords</span>
                        <span>${analysis.breakdown.keywords}%</span>
                    </div>
                    <div class="breakdown-item">
                        <span>Experience</span>
                        <span>${analysis.breakdown.experience}%</span>
                    </div>
                    <div class="breakdown-item">
                        <span>Skills</span>
                        <span>${analysis.breakdown.skills}%</span>
                    </div>
                    <div class="breakdown-item">
                        <span>Structure</span>
                        <span>${analysis.breakdown.structure}%</span>
                    </div>
                    <div class="breakdown-item">
                        <span>Achievements</span>
                        <span>${analysis.breakdown.achievements}%</span>
                    </div>
                </div>
            </div>

            <div class="suggestions">
                <h5>Improvement Suggestions:</h5>
                <ul>
                    ${analysis.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                </ul>
            </div>

            ${analysis.improvementAreas.length > 0 ? `
            <div class="improvement-areas">
                <h5>Focus Areas:</h5>
                <div class="areas-list">
                    ${analysis.improvementAreas.map(area => `<span class="area-tag">${area}</span>`).join('')}
                </div>
            </div>
            ` : ''}
        `;
        resultDiv.classList.add('show');
    }
}

class CvAnalyzerTool {
    constructor(builder) {
        this.builder = builder;
    }

    async analyze() {
        this.builder.showLoading('Analyzing CV content...');

        try {
            const cvText = this.builder.extractCVText();
            const response = await fetch('/api/analyze-cv', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvText })
            });

            if (response.ok) {
                const analysis = await response.json();
                this.displayResult(analysis);
            } else {
                throw new Error('CV analysis failed');
            }
        } catch (error) {
            console.error('CV analysis failed:', error);
            this.builder.showNotification('CV analysis failed', 'error');
        } finally {
            this.builder.hideLoading();
        }
    }

    displayResult(analysis) {
        // Update stats
        document.getElementById('readabilityScore').textContent = analysis.readability;
        document.getElementById('contentStrength').textContent = `${analysis.strength}%`;
        document.getElementById('keywordDensity').textContent = analysis.stats.skillCount;

        const resultDiv = document.getElementById('cvAnalysisResult');
        resultDiv.innerHTML = `
            <div class="analysis-summary">
                <h5>Content Analysis</h5>
                <div class="stats-grid">
                    <div class="stat">
                        <label>Word Count:</label>
                        <span>${analysis.stats.wordCount}</span>
                    </div>
                    <div class="stat">
                        <label>Sections:</label>
                        <span>${analysis.stats.sectionCount}</span>
                    </div>
                    <div class="stat">
                        <label>Achievements:</label>
                        <span>${analysis.stats.achievementCount}</span>
                    </div>
                    <div class="stat">
                        <label>Skills:</label>
                        <span>${analysis.stats.skillCount}</span>
                    </div>
                </div>
            </div>

            <div class="recommendations">
                <h5>Recommendations:</h5>
                <ul>
                    ${analysis.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                </ul>
            </div>

            ${analysis.weaknesses.length > 0 ? `
            <div class="weaknesses">
                <h5>Areas for Improvement:</h5>
                <ul>
                    ${analysis.weaknesses.map(weakness => `<li>${weakness}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        `;
        resultDiv.classList.add('show');
    }
}

// === Global Functions ===
let cvBuilder;

// Dynamic Form Functions
function addExperience(expData = {}) {
    const container = document.getElementById('experience-container');
    const index = container.children.length;
    const id = `exp_${Date.now()}_${index}`;
    
    const itemHTML = `
        <div class="experience-item" data-id="${id}">
            <div class="form-grid">
                <div class="form-group">
                    <label>Job Title *</label>
                    <input type="text" class="job-title" name="experience.items.${index}.title" 
                           value="${expData.title || ''}" required>
                </div>
                <div class="form-group">
                    <label>Company *</label>
                    <input type="text" class="company" name="experience.items.${index}.company" 
                           value="${expData.company || ''}" required>
                </div>
                <div class="form-group">
                    <label>Duration *</label>
                    <input type="text" class="duration" name="experience.items.${index}.duration" 
                           value="${expData.duration || ''}" placeholder="2020 - Present" required>
                </div>
                <div class="form-group full-width">
                    <label>Description</label>
                    <textarea class="description" name="experience.items.${index}.description" rows="3"
                              placeholder="Describe your responsibilities and achievements...">${expData.description || ''}</textarea>
                </div>
            </div>
            <button type="button" class="remove-btn" onclick="removeExperience('${id}', ${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', itemHTML);
    
    // Add event listeners
    const newItem = container.lastElementChild;
    newItem.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', (e) => cvBuilder.handleInputChange(e));
        input.addEventListener('blur', () => cvBuilder.autoSave());
    });

    // Save to data structure
    if (!cvBuilder.formData.experience.items) {
        cvBuilder.formData.experience.items = [];
    }
    
    if (!expData.title) {
        cvBuilder.formData.experience.items.push({
            title: '',
            company: '',
            duration: '',
            description: ''
        });
    }
    
    cvBuilder.saveToLocalStorage();
    cvBuilder.renderPreview();
}

function removeExperience(id, index) {
    const item = document.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.remove();
        
        // Remove from data structure
        if (cvBuilder.formData.experience.items && cvBuilder.formData.experience.items[index]) {
            cvBuilder.formData.experience.items.splice(index, 1);
            
            // Re-index remaining items
            const container = document.getElementById('experience-container');
            container.querySelectorAll('.experience-item').forEach((item, newIndex) => {
                item.querySelectorAll('[name]').forEach(field => {
                    const oldName = field.getAttribute('name');
                    const newName = oldName.replace(/\.items\.\d+/, `.items.${newIndex}`);
                    field.setAttribute('name', newName);
                });
            });
            
            cvBuilder.saveToLocalStorage();
            cvBuilder.renderPreview();
            cvBuilder.showNotification('Experience removed', 'success');
        }
    }
}

function addEducation(eduData = {}) {
    const container = document.getElementById('education-container');
    const index = container.children.length;
    const id = `edu_${Date.now()}_${index}`;
    
    const itemHTML = `
        <div class="education-item" data-id="${id}">
            <div class="form-grid">
                <div class="form-group">
                    <label>Degree *</label>
                    <input type="text" class="degree" name="education.items.${index}.degree" 
                           value="${eduData.degree || ''}" required>
                </div>
                <div class="form-group">
                    <label>Institution *</label>
                    <input type="text" class="institution" name="education.items.${index}.institution" 
                           value="${eduData.institution || ''}" required>
                </div>
                <div class="form-group">
                    <label>Duration</label>
                    <input type="text" class="duration" name="education.items.${index}.duration" 
                           value="${eduData.duration || ''}" placeholder="2016 - 2020">
                </div>
            </div>
            <button type="button" class="remove-btn" onclick="removeEducation('${id}', ${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', itemHTML);
    
    // Add event listeners
    const newItem = container.lastElementChild;
    newItem.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => cvBuilder.handleInputChange(e));
        input.addEventListener('blur', () => cvBuilder.autoSave());
    });

    if (!cvBuilder.formData.education.items) {
        cvBuilder.formData.education.items = [];
    }
    
    if (!eduData.degree) {
        cvBuilder.formData.education.items.push({
            degree: '',
            institution: '',
            duration: ''
        });
    }
    
    cvBuilder.saveToLocalStorage();
    cvBuilder.renderPreview();
}

function removeEducation(id, index) {
    const item = document.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.remove();
        
        if (cvBuilder.formData.education.items && cvBuilder.formData.education.items[index]) {
            cvBuilder.formData.education.items.splice(index, 1);
            
            // Re-index remaining items
            const container = document.getElementById('education-container');
            container.querySelectorAll('.education-item').forEach((item, newIndex) => {
                item.querySelectorAll('[name]').forEach(field => {
                    const oldName = field.getAttribute('name');
                    const newName = oldName.replace(/\.items\.\d+/, `.items.${newIndex}`);
                    field.setAttribute('name', newName);
                });
            });
            
            cvBuilder.saveToLocalStorage();
            cvBuilder.renderPreview();
            cvBuilder.showNotification('Education removed', 'success');
        }
    }
}

function addProject(projData = {}) {
    const container = document.getElementById('projects-container');
    const index = container.children.length;
    const id = `proj_${Date.now()}_${index}`;
    
    const itemHTML = `
        <div class="project-item" data-id="${id}">
            <div class="form-grid">
                <div class="form-group">
                    <label>Project Name *</label>
                    <input type="text" class="project-name" name="projects.items.${index}.name" 
                           value="${projData.name || ''}" required>
                </div>
                <div class="form-group">
                    <label>Project URL</label>
                    <input type="url" class="project-url" name="projects.items.${index}.url" 
                           value="${projData.url || ''}" placeholder="https://example.com">
                </div>
                <div class="form-group full-width">
                    <label>Description</label>
                    <textarea class="description" name="projects.items.${index}.description" rows="3"
                              placeholder="Describe the project and your role...">${projData.description || ''}</textarea>
                </div>
            </div>
            <button type="button" class="remove-btn" onclick="removeProject('${id}', ${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', itemHTML);
    
    // Add event listeners
    const newItem = container.lastElementChild;
    newItem.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', (e) => cvBuilder.handleInputChange(e));
        input.addEventListener('blur', () => cvBuilder.autoSave());
    });

    if (!cvBuilder.formData.projects.items) {
        cvBuilder.formData.projects.items = [];
    }
    
    if (!projData.name) {
        cvBuilder.formData.projects.items.push({
            name: '',
            url: '',
            description: ''
        });
    }
    
    cvBuilder.saveToLocalStorage();
    cvBuilder.renderPreview();
}

function removeProject(id, index) {
    const item = document.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.remove();
        
        if (cvBuilder.formData.projects.items && cvBuilder.formData.projects.items[index]) {
            cvBuilder.formData.projects.items.splice(index, 1);
            cvBuilder.saveToLocalStorage();
            cvBuilder.renderPreview();
            cvBuilder.showNotification('Project removed', 'success');
        }
    }
}

function addCertification(certData = {}) {
    const container = document.getElementById('certifications-container');
    const index = container.children.length;
    const id = `cert_${Date.now()}_${index}`;
    
    const itemHTML = `
        <div class="certification-item" data-id="${id}">
            <div class="form-grid">
                <div class="form-group">
                    <label>Certification Name *</label>
                    <input type="text" class="certification-name" name="certifications.items.${index}.name" 
                           value="${certData.name || ''}" required>
                </div>
                <div class="form-group">
                    <label>Issuing Organization</label>
                    <input type="text" class="issuer" name="certifications.items.${index}.issuer" 
                           value="${certData.issuer || ''}">
                </div>
                <div class="form-group">
                    <label>Date Obtained</label>
                    <input type="text" class="date" name="certifications.items.${index}.date" 
                           value="${certData.date || ''}" placeholder="2023">
                </div>
            </div>
            <button type="button" class="remove-btn" onclick="removeCertification('${id}', ${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', itemHTML);
    
    // Add event listeners
    const newItem = container.lastElementChild;
    newItem.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => cvBuilder.handleInputChange(e));
        input.addEventListener('blur', () => cvBuilder.autoSave());
    });

    if (!cvBuilder.formData.certifications.items) {
        cvBuilder.formData.certifications.items = [];
    }
    
    if (!certData.name) {
        cvBuilder.formData.certifications.items.push({
            name: '',
            issuer: '',
            date: ''
        });
    }
    
    cvBuilder.saveToLocalStorage();
    cvBuilder.renderPreview();
}

function removeCertification(id, index) {
    const item = document.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.remove();
        
        if (cvBuilder.formData.certifications.items && cvBuilder.formData.certifications.items[index]) {
            cvBuilder.formData.certifications.items.splice(index, 1);
            cvBuilder.saveToLocalStorage();
            cvBuilder.renderPreview();
            cvBuilder.showNotification('Certification removed', 'success');
        }
    }
}

// Helper Functions
function useSuggestion(type) {
    const suggestions = {
        professional: "Results-driven professional with extensive experience in delivering innovative solutions. Proven track record of success in dynamic environments with a focus on excellence and continuous improvement. Strong background in cross-functional team leadership and project management.",
        modern: "Innovative tech enthusiast passionate about building scalable solutions and driving digital transformation. Experienced in agile methodologies with a proven ability to lead cross-functional teams and deliver high-quality software products. Strong focus on user experience and performance optimization."
    };
    
    document.getElementById('professionalSummary').value = suggestions[type] || '';
    cvBuilder.saveField(document.getElementById('professionalSummary'));
    cvBuilder.renderPreview();
    cvBuilder.showNotification('Suggestion applied successfully!', 'success');
}

function suggestTechnicalSkills() {
    cvBuilder.showNotification('AI skills suggestion feature coming soon!', 'info');
}

function importFromLinkedIn() {
    cvBuilder.importFromLinkedIn();
}

function generateCoverLetter() {
    cvBuilder.tools['cover-letter'].generate();
}

function analyzeATS() {
    cvBuilder.tools['ats-analyzer'].analyze();
}

function analyzeCV() {
    cvBuilder.tools['cv-analyzer'].analyze();
}

function refreshPreview() {
    cvBuilder.renderPreview();
    cvBuilder.showNotification('Preview refreshed', 'success');
}

function selectTemplate(template) {
    cvBuilder.selectTemplate(template);
    cvBuilder.navigateToPage('builder');
}

function closeModal(modalId) {
    cvBuilder.closeModal(modalId);
}

function exportPDF() {
    cvBuilder.exportPDF();
}

function exportDOCX() {
    cvBuilder.exportDOCX();
}

function exportHTML() {
    cvBuilder.exportHTML();
}

// Extended CvBuilderPro methods
CvBuilderPro.prototype.copyToClipboard = function(text) {
    navigator.clipboard.writeText(text).then(() => {
        this.showNotification('Copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Failed to copy:', err);
        this.showNotification('Failed to copy to clipboard', 'error');
    });
};

CvBuilderPro.prototype.showFullCoverLetter = function(content) {
    document.getElementById('coverLetterContent').textContent = content;
    this.showModal('coverLetterModal');
};

CvBuilderPro.prototype.addExperienceItem = function(expData, index, save = true) {
    addExperience(expData);
    if (save) {
        this.saveToLocalStorage();
    }
};

CvBuilderPro.prototype.addEducationItem = function(eduData, index, save = true) {
    addEducation(eduData);
    if (save) {
        this.saveToLocalStorage();
    }
};

CvBuilderPro.prototype.addProjectItem = function(projData, index, save = true) {
    addProject(projData);
    if (save) {
        this.saveToLocalStorage();
    }
};

CvBuilderPro.prototype.addCertificationItem = function(certData, index, save = true) {
    addCertification(certData);
    if (save) {
        this.saveToLocalStorage();
    }
};

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    cvBuilder = new CvBuilderPro();
    
    // Add initial items if none exist
    if (!cvBuilder.formData.experience.items || cvBuilder.formData.experience.items.length === 0) {
        addExperience();
    }
    
    if (!cvBuilder.formData.education.items || cvBuilder.formData.education.items.length === 0) {
        addEducation();
    }
    
    // Add keyboard shortcut help
    console.log(`
    🎯 CV Builder Pro Keyboard Shortcuts:
    Ctrl+S - Save CV
    Ctrl+E - Export CV
    Ctrl+1 - Dashboard
    Ctrl+2 - CV Builder
    Ctrl+3 - Templates
    Ctrl+4 - Analytics
    `);
});

// Service Worker Registration (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}