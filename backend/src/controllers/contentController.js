const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/db');
const { recordAudit } = require('../middleware/auth');

// Get all published or managed institutional content
async function getAllContent(req, res) {
  try {
    const result = await query('SELECT * FROM system_content ORDER BY section_key ASC');
    const contentMap = {};
    for (const row of result.rows) {
      contentMap[row.section_key] = {
        ...row,
        image_urls: row.image_urls ? JSON.parse(row.image_urls) : [],
        meta_data: row.meta_data ? JSON.parse(row.meta_data) : {}
      };
    }
    return res.json({ list: result.rows, sections: contentMap });
  } catch (err) {
    console.error('getAllContent error:', err);
    return res.status(500).json({ error: 'Failed to retrieve institutional content: ' + err.message });
  }
}

// Get specific section content by section_key
async function getContentByKey(req, res) {
  try {
    const { key } = req.params;
    const result = await query('SELECT * FROM system_content WHERE section_key = $1', [key]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: `Content section '${key}' not found.` });
    }
    const row = result.rows[0];
    return res.json({
      ...row,
      image_urls: row.image_urls ? JSON.parse(row.image_urls) : [],
      meta_data: row.meta_data ? JSON.parse(row.meta_data) : {}
    });
  } catch (err) {
    console.error('getContentByKey error:', err);
    return res.status(500).json({ error: 'Failed to fetch content section: ' + err.message });
  }
}

// Update institutional content / banner images / announcements (Super Admin strictly)
async function updateContent(req, res) {
  try {
    const user = req.user;
    const { key } = req.params;
    const { title, subtitle, content_text, image_urls, meta_data, is_published } = req.body;

    const existing = await query('SELECT * FROM system_content WHERE section_key = $1', [key]);
    
    const imgStr = image_urls !== undefined ? (typeof image_urls === 'string' ? image_urls : JSON.stringify(image_urls)) : null;
    const metaStr = meta_data !== undefined ? (typeof meta_data === 'string' ? meta_data : JSON.stringify(meta_data)) : null;
    const published = is_published !== undefined ? Boolean(is_published) : true;

    if (existing.rows.length === 0) {
      // Create section if not exists
      const id = `cms-${uuidv4().substring(0, 8)}`;
      await query(
        `INSERT INTO system_content (id, section_key, title, subtitle, content_text, image_urls, meta_data, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, key, title || 'SLITA Institutional Banner', subtitle || null, content_text || null, imgStr || '[]', metaStr || '{}', published]
      );
    } else {
      const cur = existing.rows[0];
      await query(
        `UPDATE system_content
         SET title = COALESCE($1, title),
             subtitle = COALESCE($2, subtitle),
             content_text = COALESCE($3, content_text),
             image_urls = COALESCE($4, image_urls),
             meta_data = COALESCE($5, meta_data),
             is_published = COALESCE($6, is_published),
             updated_at = CURRENT_TIMESTAMP
         WHERE section_key = $7`,
        [
          title !== undefined ? title : null,
          subtitle !== undefined ? subtitle : null,
          content_text !== undefined ? content_text : null,
          imgStr,
          metaStr,
          is_published !== undefined ? published : null,
          key
        ]
      );
    }

    await recordAudit(user.id, 'UPDATE_FRONT_PAGE_CONTENT', 'CMS', key, { section: key, title }, req.ip);

    const updated = await query('SELECT * FROM system_content WHERE section_key = $1', [key]);
    const row = updated.rows[0];
    return res.json({
      message: `Front page section '${key}' updated successfully.`,
      section: {
        ...row,
        image_urls: row.image_urls ? JSON.parse(row.image_urls) : [],
        meta_data: row.meta_data ? JSON.parse(row.meta_data) : {}
      }
    });
  } catch (err) {
    console.error('updateContent error:', err);
    return res.status(500).json({ error: 'Failed to update front page content: ' + err.message });
  }
}

module.exports = {
  getAllContent,
  getContentByKey,
  updateContent
};
