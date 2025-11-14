import { createServer } from 'http';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join, extname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create necessary directories
const directories = ['public/uploads', 'public/exports', 'public/templates'];
directories.forEach(dir => {
    const dirPath = join(__dirname, dir);
    if (!existsSync(dirPath)) {
        mkdirSync(dirPath, { recursive: true });
    }
});

const server = createServer(async (req, res) => {
    const baseURL = 'http://' + req.headers.host + '/';
    const parsedUrl = new URL(req.url, baseURL);
    let pathname = parsedUrl.pathname;

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // API Routes
    const apiRoutes = {
        '/api/generate-cover-letter': handleCoverLetterGeneration,
        '/api/analyze-ats': handleATSAnalysis,
        '/api/analyze-cv': handleCVAnalysis,
        '/api/suggest-improvements': handleSuggestions,
        '/api/generate-skills': handleSkillsGeneration,
        '/api/export-pdf': handlePDFExport,
        '/api/save-template': handleTemplateSave,
        '/api/load-templates': handleTemplatesLoad,
        '/api/import-linkedin': handleLinkedInImport,
        '/api/dashboard-stats': handleDashboardStats,
        '/api/save-cv': handleSaveCV,
        '/api/load-cv': handleLoadCV
    };

    if (apiRoutes[pathname] && req.method === 'POST') {
        try {
            await apiRoutes[pathname](req, res);
            return;
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'API request failed' }));
            return;
        }
    }

    if (pathname === '/api/load-templates' && req.method === 'GET') {
        await handleTemplatesLoad(req, res);
        return;
    }

    // Serve static files
    serveStaticFile(req, res, pathname);
});

// API Handlers
async function handleCoverLetterGeneration(req, res) {
    const data = await getRequestBody(req);
    const coverLetter = await generateAdvancedCoverLetter(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(coverLetter));
}

async function handleATSAnalysis(req, res) {
    const data = await getRequestBody(req);
    const analysis = await performAdvancedATSAnalysis(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(analysis));
}

async function handleCVAnalysis(req, res) {
    const data = await getRequestBody(req);
    const analysis = await analyzeCVContent(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(analysis));
}

async function handleSuggestions(req, res) {
    const data = await getRequestBody(req);
    const suggestions = await generateImprovementSuggestions(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(suggestions));
}

async function handleSkillsGeneration(req, res) {
    const data = await getRequestBody(req);
    const skills = await generateRelevantSkills(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(skills));
}

async function handlePDFExport(req, res) {
    const data = await getRequestBody(req);
    const pdfBuffer = await generatePDFBuffer(data);
    res.writeHead(200, { 
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="cv_${data.personal?.fullName || 'unknown'}.pdf"`
    });
    res.end(pdfBuffer);
}

async function handleTemplateSave(req, res) {
    const data = await getRequestBody(req);
    const templateId = await saveTemplate(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, templateId }));
}

async function handleTemplatesLoad(req, res) {
    const templates = await loadTemplates();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(templates));
}

async function handleLinkedInImport(req, res) {
    const data = await getRequestBody(req);
    const profileData = await importLinkedInProfile(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(profileData));
}

async function handleDashboardStats(req, res) {
    const data = await getRequestBody(req);
    const stats = await getDashboardStats(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(stats));
}

async function handleSaveCV(req, res) {
    const data = await getRequestBody(req);
    const result = await saveCVData(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
}

async function handleLoadCV(req, res) {
    const data = await getRequestBody(req);
    const cvData = await loadCVData(data);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(cvData));
}

// Utility Functions
function getRequestBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch (error) {
                reject(error);
            }
        });
        req.on('error', reject);
    });
}

function serveStaticFile(req, res, pathname) {
    let filePath = join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
    
    if (!existsSync(filePath)) {
        filePath = join(__dirname, 'public', 'index.html');
    }

    const ext = extname(filePath);
    const contentTypes = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.pdf': 'application/pdf'
    };

    const contentType = contentTypes[ext] || 'text/plain';

    try {
        const content = readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
    } catch (error) {
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end('<h1>File not found</h1>');
    }
}

// Mock AI Functions
async function generateAdvancedCoverLetter(data) {
    const { userData, jobDescription, tone = 'professional' } = data;
    
    await new Promise(resolve => setTimeout(resolve, 1000));

    const templates = {
        professional: `Dear Hiring Manager,

I am writing to express my enthusiastic interest in the ${jobDescription.title} position at ${jobDescription.company}. With my ${userData.experience?.items?.[0]?.duration || 'extensive'} experience in ${userData.skills?.technicalSkills?.split(',')?.slice(0, 3).join(', ') || 'relevant field'}, I am confident in my ability to contribute significantly to your team.

My background includes:
${userData.experience?.items?.slice(0, 2).map(exp => `• ${exp.title} at ${exp.company}: ${exp.description?.substring(0, 100)}...`).join('\n')}

I am particularly impressed by ${jobDescription.highlights?.[0] || 'your company\'s innovative approach'} and believe my skills in ${userData.skills?.technicalSkills?.split(',')?.slice(0, 2).join(' and ')} align perfectly with your requirements.

Thank you for considering my application. I look forward to discussing how I can contribute to ${jobDescription.company}'s success.

Sincerely,
${userData.personal?.fullName}`,

        modern: `Hello ${jobDescription.company} Team,

I'm excited to apply for the ${jobDescription.title} position. My experience in ${userData.skills?.technicalSkills?.split(',')?.[0] || 'technology'} and passion for ${jobDescription.keywords?.[0] || 'innovation'} make me an ideal candidate.

What I bring to the table:
🎯 ${userData.skills?.technicalSkills?.split(',')?.slice(0, 3).join(' • ')}

Key achievements:
${userData.experience?.items?.slice(0, 1).map(exp => `⭐ ${exp.description?.substring(0, 120)}...`).join('\n')}

I'm eager to bring my expertise to ${jobDescription.company} and help drive ${jobDescription.goals?.[0] || 'meaningful results'}.

Best regards,
${userData.personal?.fullName}`
    };

    return {
        content: templates[tone] || templates.professional,
        confidence: 0.85 + Math.random() * 0.1,
        wordCount: (templates[tone] || templates.professional).split(/\s+/).length,
        readingTime: Math.ceil((templates[tone] || templates.professional).split(/\s+/).length / 200),
        tone: tone
    };
}

async function performAdvancedATSAnalysis(data) {
    const { cvText, jobDescription } = data;
    
    const jobKeywords = extractAdvancedKeywords(jobDescription.text);
    const cvKeywords = extractAdvancedKeywords(cvText);
    
    const matchedKeywords = jobKeywords.filter(keyword => 
        cvKeywords.includes(keyword)
    );
    
    const keywordScore = (matchedKeywords.length / Math.max(jobKeywords.length, 1)) * 40;
    const experienceScore = calculateExperienceScore(cvText);
    const skillsScore = calculateSkillsScore(cvKeywords, jobKeywords);
    const structureScore = analyzeStructure(cvText);
    const achievementScore = analyzeAchievements(cvText);
    
    const totalScore = Math.round(keywordScore + experienceScore + skillsScore + structureScore + achievementScore);
    
    return {
        score: totalScore,
        grade: getScoreGrade(totalScore),
        level: getScoreLevel(totalScore),
        matchedKeywords: matchedKeywords.slice(0, 20),
        missingKeywords: jobKeywords.filter(k => !cvKeywords.includes(k)).slice(0, 15),
        suggestions: generateAdvancedSuggestions(totalScore, matchedKeywords.length, jobKeywords.length, cvText),
        breakdown: {
            keywords: Math.round(keywordScore),
            experience: experienceScore,
            skills: Math.round(skillsScore),
            structure: structureScore,
            achievements: achievementScore
        },
        improvementAreas: identifyImprovementAreas(cvText, jobKeywords)
    };
}

async function analyzeCVContent(data) {
    const { cvText } = data;
    
    return {
        readability: analyzeReadability(cvText),
        strength: analyzeContentStrength(cvText),
        weaknesses: identifyContentWeaknesses(cvText),
        recommendations: generateContentRecommendations(cvText),
        stats: {
            wordCount: cvText.split(/\s+/).length,
            sectionCount: countSections(cvText),
            achievementCount: countAchievements(cvText),
            skillCount: countSkills(cvText)
        }
    };
}

async function generateImprovementSuggestions(data) {
    const { cvText, focusArea } = data;
    
    const suggestions = {
        content: [
            "Add more quantifiable achievements with numbers and percentages",
            "Include specific technical skills and tools used",
            "Use action verbs to start each bullet point",
            "Highlight leadership and collaboration experiences"
        ],
        structure: [
            "Ensure consistent formatting throughout",
            "Use clear section headings",
            "Maintain reverse chronological order",
            "Keep CV length between 1-2 pages"
        ],
        keywords: [
            "Incorporate industry-specific terminology",
            "Match keywords from job description",
            "Include both technical and soft skills",
            "Add relevant certifications and training"
        ]
    };
    
    return {
        focusArea,
        suggestions: suggestions[focusArea] || suggestions.content,
        priority: "high",
        estimatedTime: "15-30 minutes"
    };
}

async function generateRelevantSkills(data) {
    const { industry, experienceLevel, jobKeywords } = data;
    
    const skillCategories = {
        technical: generateTechnicalSkills(industry),
        soft: ['Communication', 'Leadership', 'Problem-solving', 'Teamwork', 'Adaptability'],
        tools: generateTools(industry),
        certifications: generateCertifications(industry)
    };
    
    return {
        recommended: skillCategories,
        industrySpecific: getIndustrySkills(industry),
        trending: getTrendingSkills(industry)
    };
}

async function importLinkedInProfile(data) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
        success: true,
        profile: {
            personal: {
                fullName: "John Doe",
                jobTitle: "Senior Software Engineer",
                email: "john.doe@email.com",
                phone: "+1 (555) 123-4567",
                location: "San Francisco, CA",
                linkedin: "https://linkedin.com/in/johndoe"
            },
            summary: {
                professionalSummary: "Experienced software engineer with 5+ years in full-stack development. Specialized in JavaScript, React, and Node.js with a passion for building scalable web applications."
            },
            experience: {
                items: [
                    {
                        title: "Senior Software Engineer",
                        company: "Tech Company Inc.",
                        duration: "2020 - Present",
                        description: "Led development of customer-facing web applications using React and Node.js. Improved application performance by 40% through code optimization."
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
                technicalSkills: "JavaScript, React, Node.js, Python, SQL, AWS, Docker",
                softSkills: "Leadership, Communication, Problem-solving",
                tools: "Git, VS Code, Jira, Figma"
            }
        }
    };
}

async function getDashboardStats(data) {
    return {
        cvScore: 78,
        completeness: 85,
        atsScore: 72,
        improvements: 3,
        templatesUsed: 2,
        exports: 5,
        lastUpdated: new Date().toISOString()
    };
}

async function saveCVData(data) {
    const cvId = data.cvId || 'cv_' + Date.now();
    const filePath = join(__dirname, 'public/uploads', cvId + '.json');
    writeFileSync(filePath, JSON.stringify(data, null, 2));
    return { success: true, cvId };
}

async function loadCVData(data) {
    const filePath = join(__dirname, 'public/uploads', data.cvId + '.json');
    if (existsSync(filePath)) {
        const content = readFileSync(filePath, 'utf8');
        return JSON.parse(content);
    }
    return { error: 'CV not found' };
}

async function generatePDFBuffer(data) {
    const pdfContent = `
        CV for: ${data.personal?.fullName || 'Unknown'}
        Email: ${data.personal?.email || 'N/A'}
        Phone: ${data.personal?.phone || 'N/A'}
        Location: ${data.personal?.location || 'N/A'}
        
        Professional Summary:
        ${data.summary?.professionalSummary || 'N/A'}
        
        Experience:
        ${data.experience?.items?.map(exp => `
          ${exp.title} at ${exp.company} (${exp.duration})
          ${exp.description}
        `).join('\n') || 'N/A'}
        
        Generated on: ${new Date().toLocaleString()}
    `;
    return Buffer.from(pdfContent);
}

async function saveTemplate(data) {
    const templateId = 'template_' + Date.now();
    const templatePath = join(__dirname, 'public/templates', templateId + '.json');
    writeFileSync(templatePath, JSON.stringify(data, null, 2));
    return templateId;
}

async function loadTemplates() {
    return [
        { id: '1', name: 'Professional Blue', category: 'professional', color: '#2563eb' },
        { id: '2', name: 'Modern Dark', category: 'modern', color: '#1e293b' },
        { id: '3', name: 'Creative Color', category: 'creative', color: '#8b5cf6' },
        { id: '4', name: 'Executive Classic', category: 'executive', color: '#475569' },
        { id: '5', name: 'Minimal Clean', category: 'minimal', color: '#64748b' }
    ];
}

// Helper functions (previous implementations)
function extractAdvancedKeywords(text) {
    if (!text) return [];
    const words = text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(word => word.length > 2);
    const stopWords = new Set(['the', 'and', 'for', 'with', 'this', 'that', 'have', 'from', 'they', 'were']);
    return [...new Set(words.filter(word => !stopWords.has(word)))];
}

function calculateExperienceScore(cvText) {
    let score = 0;
    if (cvText.length > 500) score += 15;
    if (cvText.includes('managed') || cvText.includes('led')) score += 5;
    return Math.min(score, 20);
}

function calculateSkillsScore(cvKeywords, jobKeywords) {
    const relevantSkills = cvKeywords.filter(skill => 
        jobKeywords.some(jobSkill => skill.includes(jobSkill) || jobSkill.includes(skill))
    );
    return Math.min((relevantSkills.length / Math.max(jobKeywords.length, 1)) * 15, 15);
}

function analyzeStructure(cvText) {
    let score = 10;
    const sections = ['experience', 'education', 'skills', 'summary'];
    sections.forEach(section => {
        if (cvText.toLowerCase().includes(section)) score += 2;
    });
    return Math.min(score, 10);
}

function analyzeAchievements(cvText) {
    let score = 0;
    const achievementIndicators = ['increased', 'improved', 'reduced', 'achieved'];
    achievementIndicators.forEach(indicator => {
        if (cvText.toLowerCase().includes(indicator)) score += 2;
    });
    return Math.min(score, 10);
}

function getScoreGrade(score) {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    return 'C';
}

function getScoreLevel(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Good';
    return 'Needs Improvement';
}

function generateAdvancedSuggestions(score, matched, total, cvText) {
    const suggestions = [];
    if (score < 70) suggestions.push(`Improve keyword matching: ${matched}/${total} keywords matched`);
    if (!cvText.includes('%')) suggestions.push("Add quantifiable achievements with percentages");
    suggestions.push("Use action verbs to start each bullet point");
    return suggestions.slice(0, 4);
}

function identifyImprovementAreas(cvText, jobKeywords) {
    const areas = [];
    if (cvText.split(/\s+/).length < 400) areas.push("Content Depth");
    if (!cvText.match(/\d+%/)) areas.push("Quantifiable Achievements");
    return areas;
}

function analyzeReadability(text) {
    const words = text.split(/\s+/).length;
    const sentences = text.split(/[.!?]+/).length;
    const avgSentenceLength = words / sentences;
    return avgSentenceLength < 20 ? 'Excellent' : 'Good';
}

function analyzeContentStrength(text) {
    let strength = 0;
    if (text.includes('achieved') || text.includes('implemented')) strength += 25;
    if (text.match(/\d+%/)) strength += 25;
    return strength;
}

function identifyContentWeaknesses(text) {
    const weaknesses = [];
    if (text.split(/\s+/).length < 300) weaknesses.push('Too brief');
    if (!text.match(/\d/)) weaknesses.push('Lacks quantifiable data');
    return weaknesses;
}

function generateContentRecommendations(text) {
    const recommendations = [];
    if (text.split(/\s+/).length < 400) recommendations.push('Expand on experiences with more detail');
    if (!text.match(/\d+%/)) recommendations.push('Add percentage-based achievements');
    return recommendations;
}

function countSections(text) {
    const sections = ['experience', 'education', 'skills', 'projects'];
    return sections.filter(section => text.toLowerCase().includes(section)).length;
}

function countAchievements(text) {
    return (text.match(/\d+%|\$\d+|increased|improved|reduced/g) || []).length;
}

function countSkills(text) {
    return (text.match(/[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g) || []).length;
}

function generateTechnicalSkills(industry) {
    const skills = {
        'it': ['JavaScript', 'Python', 'React', 'Node.js', 'SQL', 'AWS'],
        'design': ['Figma', 'Adobe Creative Suite', 'UI/UX Design', 'Prototyping'],
        'marketing': ['SEO', 'Google Analytics', 'Content Strategy', 'Social Media']
    };
    return skills[industry] || skills.it;
}

function generateTools(industry) {
    const tools = {
        'it': ['VS Code', 'Git', 'Docker', 'Jira'],
        'design': ['Sketch', 'InVision', 'Zeplin', 'Principle']
    };
    return tools[industry] || tools.it;
}

function generateCertifications(industry) {
    const certs = {
        'it': ['AWS Certified', 'Google Cloud', 'Scrum Master'],
        'design': ['Adobe Certified', 'Google UX Design']
    };
    return certs[industry] || certs.it;
}

function getIndustrySkills(industry) {
    return [`${industry} Strategy`, `${industry} Analysis`, `${industry} Management`];
}

function getTrendingSkills(industry) {
    return ['AI/ML', 'Cloud Computing', 'Data Analysis', 'Agile Methodology'];
}

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`🚀 CV Builder Pro running on http://localhost:${PORT}`);
    console.log(`⭐ All features enabled: Dashboard, Templates, AI Tools, Export`);
    console.log(`📊 Real-time preview, LinkedIn import, ATS analysis`);
});