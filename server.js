import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Path to the English Learning notes stored locally in the web app
const VAULT_PATH = path.resolve(__dirname, 'English_Learning');

app.use(cors());
app.use(express.json());

// Serve mistake log images directly from the vault
app.use('/api/images', express.static(path.join(VAULT_PATH, '03_MISTAKE_LOG')));

/**
 * Parser for Mistake Logs
 */
function parseMistakeLogs() {
  const mistakesPath = path.join(VAULT_PATH, '03_MISTAKE_LOG');
  let allMistakes = [];

  try {
    if (!fs.existsSync(mistakesPath)) return [];
    const files = fs.readdirSync(mistakesPath).filter(f => f.endsWith('.md'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(mistakesPath, file), 'utf8');
      const blocks = content.split(/\n## ❌ /);
      
      // The first block is the frontmatter/header, skip it unless it has a mistake
      // Check if first block actually starts with ## ❌ (if the file started with it)
      const startIdx = content.trim().startsWith('## ❌') ? 0 : 1;

      for (let i = startIdx; i < blocks.length; i++) {
        const block = blocks[i];
        const lines = block.split('\n');
        const title = lines[0].trim();
        const blockText = lines.slice(1).join('\n');

        // Extract image references like ![[Image_Name.png]] or ![caption](path)
        let image = null;
        const imgRegex = /!\[\[([^\]]+)\]\]|!\[[^\]]*\]\(([^)]+)\)/;
        const imgMatch = blockText.match(imgRegex);
        if (imgMatch) {
          image = imgMatch[1] || imgMatch[2];
        }

        // Extract learning link like [[Link]]
        let link = null;
        const linkRegex = /\[\[([^\]]+)\]\]/;
        const linkMatch = blockText.match(linkRegex);
        if (linkMatch) {
          link = linkMatch[1];
        }

        // Extract cause/explanation
        let explanation = '';
        const expRegex = /-\s+\*\*Nguyên nhân sai:\*\*([\s\S]*?)(?=\n-\s+\*\*|\n##|$)/i;
        const expMatch = blockText.match(expRegex);
        if (expMatch) {
          explanation = expMatch[1].trim();
        }

        // Now extract sentences (handle both single and list formats)
        let pairs = [];

        // Check if there are lists of wrong and correct sentences
        const wrongListMatch = blockText.match(/-\s+\*\*Các câu sai:\*\*([\s\S]*?)(?=\n-\s+\*\*|\n##|$)/i);
        const correctListMatch = blockText.match(/-\s+\*\*Sửa đúng:\*\*([\s\S]*?)(?=\n-\s+\*\*|\n##|$)/i);

        if (wrongListMatch && correctListMatch) {
          // Parse sub-items (e.g. * `sentence` or - `sentence`)
          const extractSentences = (text) => {
            const listLines = text.split('\n');
            const list = [];
            for (const line of listLines) {
              const match = line.match(/[\*\-]\s+`([^`]+)`|[\*\-]\s+([^\n]+)/);
              if (match) {
                // Remove trailing checkmarks/crosses and bold formatting
                let clean = (match[1] || match[2]).replace(/[❌✅]/g, '').trim();
                list.push(clean);
              }
            }
            return list;
          };

          const wrongList = extractSentences(wrongListMatch[1]);
          const correctList = extractSentences(correctListMatch[1]);

          const minLen = Math.min(wrongList.length, correctList.length);
          for (let j = 0; j < minLen; j++) {
            pairs.push({
              wrong: wrongList[j],
              correct: correctList[j]
            });
          }
        } else {
          // Single sentence format
          const wrongMatch = blockText.match(/-\s+\*\*Câu sai:\*\*.*?`([^`]+)`|-\s+\*\*Câu sai:\*\*([^\n]+)/i);
          const correctMatch = blockText.match(/-\s+\*\*Sửa đúng:\*\*.*?`([^`]+)`|-\s+\*\*Sửa đúng:\*\*([^\n]+)/i);

          if (wrongMatch && correctMatch) {
            pairs.push({
              wrong: (wrongMatch[1] || wrongMatch[2]).trim(),
              correct: (correctMatch[1] || correctMatch[2]).trim()
            });
          }
        }

        for (const pair of pairs) {
          allMistakes.push({
            id: `mistake-${file}-${allMistakes.length}`,
            sourceFile: file,
            title,
            wrong: pair.wrong,
            correct: pair.correct,
            explanation,
            image,
            link
          });
        }
      }
    }
  } catch (err) {
    console.error('Error parsing mistakes:', err);
  }

  return allMistakes;
}

/**
 * Parser for Vocabulary Flashcards (finds all lines with `::`)
 */
function parseVocabulary() {
  const vocabPath = path.join(VAULT_PATH, '02_VOCAB_&_PHRASAL_VERBS');
  let flashcards = [];

  try {
    if (!fs.existsSync(vocabPath)) return [];
    const files = fs.readdirSync(vocabPath).filter(f => f.endsWith('.md'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(vocabPath, file), 'utf8');
      const lines = content.split('\n');

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('::')) {
          const parts = line.split('::');
          if (parts.length >= 2) {
            const question = parts[0].replace(/^-\s+/, '').trim();
            const answer = parts[1].trim();
            const topic = file.replace('Topic_', '').replace('Root_', '').replace('.md', '');
            const category = file.startsWith('Root_') ? 'Phrasal Verb' : 'Topic Vocabulary';

            flashcards.push({
              id: `vocab-${file}-${i}`,
              sourceFile: file,
              topic,
              category,
              question,
              answer
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('Error parsing vocabulary:', err);
  }

  return flashcards;
}

/**
 * Parser for Grammar notes
 */
function parseGrammar() {
  const grammarPath = path.join(VAULT_PATH, '01_GRAMMAR');
  let grammarNotes = [];

  try {
    if (!fs.existsSync(grammarPath)) return [];
    const files = fs.readdirSync(grammarPath).filter(f => f.endsWith('.md'));

    for (const file of files) {
      const content = fs.readFileSync(path.join(grammarPath, file), 'utf8');
      const title = file.replace('.md', '');
      
      // Extract formula section
      let formula = '';
      const formulaMatch = content.match(/## 🎯 Công thức tổng quát([\s\S]*?)(?=## 💡|$)/i);
      if (formulaMatch) {
        formula = formulaMatch[1].trim();
      }

      // Extract exam traps
      let traps = '';
      const trapsMatch = content.match(/## 💡 Các trường hợp đặc biệt & Bẫy phòng thi([\s\S]*?)(?=## 🧠|## 🔗|$)/i);
      if (trapsMatch) {
        traps = trapsMatch[1].trim();
      }

      // Extract flashcards (lines with :: inside grammar)
      const lines = content.split('\n');
      const cards = [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('::')) {
          const parts = lines[i].split('::');
          cards.push({
            question: parts[0].replace(/^-\s+/, '').trim(),
            answer: parts[1].trim()
          });
        }
      }

      grammarNotes.push({
        id: `grammar-${file}`,
        title,
        formula,
        traps,
        cards
      });
    }
  } catch (err) {
    console.error('Error parsing grammar:', err);
  }

  return grammarNotes;
}

// API Endpoints
app.get('/api/mistakes', (req, res) => {
  const mistakes = parseMistakeLogs();
  res.json(mistakes);
});

app.get('/api/vocab', (req, res) => {
  const vocab = parseVocabulary();
  res.json(vocab);
});

app.get('/api/grammar', (req, res) => {
  const grammar = parseGrammar();
  res.json(grammar);
});

app.get('/api/toeic-questions', (req, res) => {
  try {
    const questionsPath = path.join(__dirname, 'data/toeic_questions.json');
    if (fs.existsSync(questionsPath)) {
      const data = fs.readFileSync(questionsPath, 'utf8');
      res.json(JSON.parse(data));
    } else {
      res.status(404).json({ error: 'Không tìm thấy ngân hàng câu hỏi TOEIC!' });
    }
  } catch (err) {
    console.error('Lỗi khi đọc file câu hỏi TOEIC:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi tải câu hỏi.' });
  }
});

app.get('/api/stats', (req, res) => {
  const mistakes = parseMistakeLogs();
  const vocab = parseVocabulary();
  const grammar = parseGrammar();

  res.json({
    totalMistakes: mistakes.length,
    totalVocab: vocab.length,
    totalGrammar: grammar.length
  });
});


// HELPER FUNCTIONS FOR AUTOMATIC OBSIDIAN UPDATES
function appendMistakeToObsidian(mistake) {
  const filePath = path.join(VAULT_PATH, '03_MISTAKE_LOG/MyEnglishLab_Errors.md');
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  const mistakeBlock = `
## ❌ ${mistake.title}
- **Câu sai:** \`${mistake.wrong}\`
- **Nguyên nhân sai:** ${mistake.explanation}
- **Sửa đúng:** \`${mistake.correct}\`
- **🔗 Liên kết học tập:** [[${mistake.link || 'Comparison'}]]
`;

  // Insert before the footer
  const footerMarker = '\n---\n*Xem thêm:*';
  const footerMarkerAlt = '\n---\n*Xem thêm:';
  
  let markerIdx = content.indexOf(footerMarker);
  if (markerIdx === -1) markerIdx = content.indexOf(footerMarkerAlt);
  
  if (markerIdx !== -1) {
    content = content.substring(0, markerIdx) + mistakeBlock + content.substring(markerIdx);
  } else {
    content += '\n' + mistakeBlock;
  }
  
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`[Obsidian API] Saved new mistake: "${mistake.title}"`);
}

function appendVocabToObsidian(vocab) {
  const dateStr = new Date().toISOString().split('T')[0];
  const timeStr = new Date().toTimeString().split(' ')[0].substring(0, 5);

  if (vocab.root) {
    const rootName = vocab.root.toUpperCase();
    const fileName = `Root_${rootName}.md`;
    const filePath = path.join(VAULT_PATH, '02_VOCAB_&_PHRASAL_VERBS', fileName);
    
    // Create from template if not exists
    if (!fs.existsSync(filePath)) {
      const templatePath = path.join(VAULT_PATH, 'Templates/Template_Vocab_Root.md');
      let template = fs.existsSync(templatePath) 
        ? fs.readFileSync(templatePath, 'utf8')
        : `---\ntype: vocabulary\ncategory: root-verb\ncreated: {{date}} {{time}}\ntags:\n  - english/vocab\n---\n# Các cụm động từ với {{title}} (Root Verb)\n\n## 📌 Phrasal Verbs & Collocations thường gặp\n\n## 🔗 Liên kết Ngữ pháp & Lỗi sai liên quan\n\n---\n*Xem thêm:* [[README_English_Learning|Cẩm nang vận hành hệ thống]]`;

      template = template
        .replace(/{{title}}/g, rootName)
        .replace(/{{date}}/g, dateStr)
        .replace(/{{time}}/g, timeStr);
      fs.writeFileSync(filePath, template, 'utf8');
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    const newVerb = `
- **${vocab.word}:** ${vocab.meaning}
  * *Ngữ cảnh sử dụng:* ${vocab.context || 'Giao tiếp hàng ngày'}
  * *Ví dụ:* ${vocab.exampleEng} (${vocab.exampleVie})
`;

    const header = '## 📌 Phrasal Verbs & Collocations thường gặp';
    const idx = content.indexOf(header);
    if (idx !== -1) {
      const insertPos = idx + header.length;
      content = content.substring(0, insertPos) + '\n' + newVerb + content.substring(insertPos);
    } else {
      content += '\n' + newVerb;
    }

    const cardLine = `\n${vocab.meaning} (Cụm động từ với ${rootName}) :: ${vocab.word}`;
    const footerMarker = '\n---';
    const fIdx = content.lastIndexOf(footerMarker);
    if (fIdx !== -1) {
      content = content.substring(0, fIdx) + cardLine + '\n' + content.substring(fIdx);
    } else {
      content += cardLine;
    }
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[Obsidian API] Saved new phrasal verb: "${vocab.word}" to Root_${rootName}.md`);
  } else {
    const topicName = vocab.topic ? vocab.topic.charAt(0).toUpperCase() + vocab.topic.slice(1) : 'General';
    const fileName = `Topic_${topicName}.md`;
    const filePath = path.join(VAULT_PATH, '02_VOCAB_&_PHRASAL_VERBS', fileName);
    
    if (!fs.existsSync(filePath)) {
      const templatePath = path.join(VAULT_PATH, 'Templates/Template_Vocab_Topic.md');
      let template = fs.existsSync(templatePath)
        ? fs.readFileSync(templatePath, 'utf8')
        : `---\ntype: vocabulary\ncategory: topic\ncreated: {{date}} {{time}}\ntags:\n  - english/vocab\n---\n# Từ vựng chủ đề: {{title}}\n\n## 💡 Từ vựng & Cụm từ cốt lõi (Core Vocab)\n\n## 🧠 Thử thách phản xạ (Spaced Repetition)\n\n---\n*Xem thêm:* [[README_English_Learning|Cẩm nang vận hành hệ thống]]`;
      
      template = template
        .replace(/{{title}}/g, topicName)
        .replace(/{{date}}/g, dateStr)
        .replace(/{{time}}/g, timeStr);
      fs.writeFileSync(filePath, template, 'utf8');
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    const newVocab = `
- **${vocab.word}:** ${vocab.ipa || ''} | ${vocab.type || 'Noun'} | ${vocab.meaning}
  * *Ngữ cảnh/Cách dùng:* ${vocab.context || 'Văn phòng/IELTS'}
  * *Ví dụ:* ${vocab.exampleEng} (${vocab.exampleVie})
`;

    const header = '## 💡 Từ vựng & Cụm từ cốt lõi (Core Vocab)';
    const idx = content.indexOf(header);
    if (idx !== -1) {
      const insertPos = idx + header.length;
      content = content.substring(0, insertPos) + '\n' + newVocab + content.substring(insertPos);
    } else {
      content += '\n' + newVocab;
    }

    const cardLine = `\n${vocab.word} :: ${vocab.meaning} (${vocab.exampleEng})`;
    const subHeader = '## 🧠 Thử thách phản xạ (Spaced Repetition)';
    const sIdx = content.indexOf(subHeader);
    if (sIdx !== -1) {
      const insertPos = sIdx + subHeader.length;
      content = content.substring(0, insertPos) + '\n' + cardLine + content.substring(insertPos);
    } else {
      content += cardLine;
    }
    
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[Obsidian API] Saved new vocab: "${vocab.word}" to Topic_${topicName}.md`);
  }
}

// API ROUTE FOR DIRECT CHAT WITH MISTAKE/VOCAB EXTRACTION
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  const apiKey = req.headers['x-api-key'];
  
  if (!apiKey) {
    return res.status(400).json({ error: 'Vui lòng cung cấp Gemini API Key trong phần cài đặt!' });
  }

  const systemInstruction = `
You are an expert English learning assistant tutoring a student named Khánh. The user will send you questions, vocabularies, sentences, or mistake logs.
Analyze the user's message and determine if it contains:
1. A grammar mistake log ('mistake') - where they made an error and want to learn the explanation and write it down.
2. A vocabulary lookup ('vocab') - where they ask for a meaning/usage of a word, phrasal verb, or idiom.
3. A general query ('general') - standard conversation or general grammar check without direct vault logging.

Return a JSON object in this format:
{
  "type": "mistake" | "vocab" | "general",
  "reply": "Your detailed tutor response in Vietnamese. Use rich Markdown elements (bold, lists, blockquotes, code blocks) to make it highly visual. Be professional, supportive, and clear.",
  "data": {
    // Fill this ONLY if type is "mistake"
    "mistake": {
      "title": "Short title describing the mistake (e.g. 'Sai thì hiện tại đơn với trạng thái')",
      "wrong": "The incorrect sentence that user had",
      "correct": "The correct sentence format",
      "explanation": "Brief explanation in Vietnamese of why it was wrong and how to fix it.",
      "link": "The matching grammar node in Obsidian (e.g. 'Comparison' or 'Passive Voice' or 'Present Tenses' or 'Stative Verbs' or 'So and Such')"
    },
    // Fill this ONLY if type is "vocab"
    "vocab": {
      "word": "The English word or phrasal verb in lowercase",
      "ipa": "IPA pronunciation (e.g. /dɪsˈrʌpt/)",
      "meaning": "Vietnamese meaning",
      "type": "Noun" | "Verb" | "Adjective" | "Phrasal Verb" | etc.,
      "context": "Context or usage (e.g. 'Daily Conversation', 'IELTS Writing Task 2', 'Business meeting')",
      "exampleEng": "A clear English example sentence",
      "exampleVie": "Vietnamese translation of the example sentence",
      "root": "If it is a phrasal verb, write the root verb in UPPERCASE (e.g., 'TAKE' for 'take on', 'BREAK' for 'break down'). Otherwise write null.",
      "topic": "If it is a general word, write a single word topic category (e.g., 'Finance', 'Administration', 'Buildings', 'Adverbs'). Otherwise write null."
    }
  }
}
`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: systemInstruction },
              { text: `User message: ${message}` }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    const result = await response.json();
    
    if (result.error) {
      return res.status(500).json({ error: result.error.message });
    }

    const textResponse = result.candidates[0].content.parts[0].text;
    const jsonParsed = JSON.parse(textResponse);

    // If it is a mistake or vocab, append to local Obsidian vault files on disk
    if (jsonParsed.type === 'mistake' && jsonParsed.data && jsonParsed.data.mistake) {
      appendMistakeToObsidian(jsonParsed.data.mistake);
    } else if (jsonParsed.type === 'vocab' && jsonParsed.data && jsonParsed.data.vocab) {
      appendVocabToObsidian(jsonParsed.data.vocab);
    }

    res.json({
      type: jsonParsed.type,
      reply: jsonParsed.reply
    });
  } catch (err) {
    console.error('Error in AI Tutor chat endpoint:', err);
    res.status(500).json({ error: 'Đã xảy ra lỗi khi trao đổi với AI Tutor.' });
  }
});

// API ROUTE TO CRAWL TOEIC QUESTIONS FROM STUDY4
app.post('/api/crawl', async (req, res) => {
  const { sessionid, csrftoken, testId, testName } = req.body;

  if (!sessionid || !csrftoken || !testId) {
    return res.status(400).json({ error: 'Thiếu thông tin cấu hình cào dữ liệu.' });
  }

  // Split by comma to support batch crawling
  const testItems = testId.split(',').map(item => item.trim()).filter(Boolean);
  
  if (testItems.length === 0) {
    return res.status(400).json({ error: 'Đường dẫn bài thi hoặc Mã đề không hợp lệ.' });
  }

  const scriptPath = path.join(__dirname, 'crawlers/study4_crawler.py');
  const dbPath = path.join(__dirname, 'data/toeic_questions.json');

  let totalAdded = 0;
  let logs = '';
  let successCount = 0;
  let failedCount = 0;

  for (const item of testItems) {
    try {
      console.log(`[Crawler] Starting crawl for item: ${item}`);
      
      const args = [
        scriptPath,
        '--sessionid', sessionid,
        '--csrftoken', csrftoken,
        '--test_id', item
      ];
      
      if (testItems.length === 1 && testName && testName.trim()) {
        args.push('--test_name', testName.trim());
      }
      
      args.push('--output', dbPath);

      const result = await new Promise((resolve) => {
        const pythonProcess = spawn('python', args);
        let stdout = '';
        let stderr = '';

        pythonProcess.stdout.on('data', (data) => {
          stdout += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
          stderr += data.toString();
        });

        pythonProcess.on('close', (code) => {
          if (code === 0) {
            const match = stdout.match(/added (\d+) new questions/);
            const added = match ? parseInt(match[1]) : 0;
            resolve({ success: true, added, stdout });
          } else {
            resolve({ success: false, error: stderr || stdout });
          }
        });
      });

      if (result.success) {
        successCount++;
        totalAdded += result.added;
        logs += `[THÀNH CÔNG] ${item}: Thêm ${result.added} câu hỏi.\n`;
      } else {
        failedCount++;
        logs += `[THẤT BẠI] ${item}: Lỗi - ${result.error.split('\n')[0] || 'Lỗi không xác định'}\n`;
      }
    } catch (err) {
      failedCount++;
      logs += `[LỖI] ${item}: ${err.message}\n`;
    }
  }

  res.json({
    success: successCount > 0,
    message: `Cào dữ liệu hoàn tất!`,
    logs,
    addedCount: totalAdded,
    summary: `Thành công: ${successCount}/${testItems.length} đề. Thêm mới: ${totalAdded} câu hỏi.`
  });
});

function appendToeicMistakeToObsidian(mistake) {
  const filePath = path.join(VAULT_PATH, '03_MISTAKE_LOG/TOEIC_Errors.md');
  const dateStr = new Date().toISOString().split('T')[0];
  const timeStr = new Date().toTimeString().split(' ')[0].substring(0, 5);

  if (!fs.existsSync(filePath)) {
    const template = `---
type: mistake-log
category: toeic
created: ${dateStr} ${timeStr}
tags:
  - english/mistakes
---
# Nhật ký lỗi sai TOEIC

*Xem thêm:* [[README_English_Learning|Cẩm nang vận hành hệ thống]]

`;
    fs.writeFileSync(filePath, template, 'utf8');
  }

  let content = fs.readFileSync(filePath, 'utf8');

  const mistakeBlock = `
## ❌ Sai câu TOEIC: ${mistake.source} - ${mistake.questionId}
- **Câu sai:** \`${mistake.wrong}\`
- **Nguyên nhân sai:** ${mistake.explanation}
- **Sửa đúng:** \`${mistake.correct}\`
- **🔗 Liên kết học tập:** [[${mistake.category || 'Other Grammar'}]]
`;

  content += '\n' + mistakeBlock;
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`[Obsidian API] Saved new TOEIC mistake: "${mistake.questionId}"`);
}

// API ROUTE TO SAVE TOEIC MISTAKE TO OBSIDIAN
app.post('/api/toeic/save-mistake', (req, res) => {
  const { source, questionId, wrong, correct, explanation, category } = req.body;

  if (!wrong || !correct) {
    return res.status(400).json({ error: 'Thiếu thông tin câu sai hoặc sửa đúng.' });
  }

  try {
    appendToeicMistakeToObsidian({ source, questionId, wrong, correct, explanation, category });
    res.json({ success: true, message: 'Đã lưu lỗi sai vào Obsidian thành công!' });
  } catch (err) {
    console.error('Error saving TOEIC mistake:', err);
    res.status(500).json({ error: 'Lỗi khi ghi vào file Obsidian.' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
  console.log(`Obsidian Vault path: ${VAULT_PATH}`);
});

