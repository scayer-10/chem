/**
 * Chem Activity Results receiver (v2: answer-level detail).
 * Paste this whole file into Extensions > Apps Script of the "Chem Activity Results" sheet (replace everything),
 * then Deploy > Manage deployments > pencil (Edit) > Version: New version > Deploy. The web app URL stays the same.
 *
 * Every finished activity sends one row to "All Results" and to a tab named for the activity.
 * Activities that send answer detail (v2) also add:
 *   - one row per question to "All Answers" (what each student got wrong, how many tries, points)
 *   - one row per wrong answer to "Wrong Picks" (so the most common wrong answers can be counted)
 * and the sheet keeps two live views built from those rows:
 *   - "Struggle Report": pick an activity (and a class color), see the questions with the lowest first-try %,
 *     the score by stage, and the most common wrong answers.
 *   - "Student View": pick an activity and a student to see every question they missed and what they picked.
 */
const MAIN_TAB = 'All Results';
const ANS_TAB = 'All Answers';
const WRONG_TAB = 'Wrong Picks';
const REPORT_TAB = 'Struggle Report';
const STUDENT_TAB = 'Student View';
const HEADERS = ['Timestamp','First name','Class color','Activity','Score','Max','Percent',
                 'Part scores','Completion Code','Strong','Getting there','Needs work',
                 '1st-try points','2nd-try points','2nd-try pts on 2-choice Qs','1st-try % (1st-try pts ÷ max)',
                 'Missed on 1st try (what they picked)'];
const ANS_HEADERS = ['Timestamp','First name','Class color','Activity','Stage','Step','Question',
                     'Correct answer','Wrong answers tried','Tries','Points','Right 1st try (1/0)','2-choice?','Completion Code'];
const WRONG_HEADERS = ['Timestamp','First name','Class color','Activity','Stage','Question','Wrong answer'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    const code = clean_(d.code, 40);
    if (!/^[A-Z]{3}-[0-9A-Z]{4}-\d{4}-[0-9A-Z]{4}$/.test(code)) return out_('bad code');
    const activity = clean_(d.activity, 120) || 'Unknown activity';
    const ss = SpreadsheetApp.getActive();
    const main = tab_(ss, MAIN_TAB, HEADERS);

    // Skip exact repeats (same activity + same code already recorded).
    const last = main.getLastRow();
    if (last > 1) {
      const from = Math.max(2, last - 1999);
      const rows = main.getRange(from, 4, last - from + 1, 6).getValues(); // D..I
      if (rows.some(r => r[0] === activity && r[5] === code)) return out_('duplicate');
    }

    const now = new Date(), name = clean_(d.name, 40), color = clean_(d.color, 20);
    const answers = Array.isArray(d.answers) ? d.answers.slice(0, 200) : [];
    let firstPts = '', secondPts = '', binSecond = '', missed = '';
    if (answers.length) {
      const scored = answers.filter(a => a[6] !== '' && a[6] != null);
      firstPts = 2 * scored.filter(a => Number(a[6]) === 2).length;
      secondPts = scored.filter(a => Number(a[6]) === 1).length;
      binSecond = scored.filter(a => Number(a[6]) === 1 && a[7]).length;
      missed = scored.filter(a => Number(a[6]) !== 2)
        .map(a => '• ' + plain_(a[2] || a[1], 90) + (a[4] ? ' → picked ' + plain_(a[4], 60) : ''))
        .join('\n').slice(0, 2000);
    }

    const row = [now, name, color, activity,
                 Number(d.score) || 0, Number(d.max) || 0, null,
                 clean_(d.parts, 800), code, clean_(d.strong, 800), clean_(d.mid, 800), clean_(d.weak, 800),
                 firstPts, secondPts, binSecond, null, clean_(missed, 2000)];
    [main, tab_(ss, tabName_(activity), HEADERS)].forEach(sh => {
      sh.appendRow(row);
      const r = sh.getLastRow();
      sh.getRange(r, 7).setFormula('=IF(F' + r + '=0,0,E' + r + '/F' + r + ')');
      if (firstPts !== '') sh.getRange(r, 16).setFormula('=IF(F' + r + '=0,0,M' + r + '/F' + r + ')');
    });

    if (answers.length) {
      const ans = tab_(ss, ANS_TAB, ANS_HEADERS), wrong = tab_(ss, WRONG_TAB, WRONG_HEADERS);
      const aRows = [], wRows = [];
      answers.forEach(a => {
        const pts = (a[6] === '' || a[6] == null) ? '' : Number(a[6]);
        aRows.push([now, name, color, activity, clean_(a[0], 80), clean_(a[1], 120), clean_(a[2], 200),
                    clean_(a[3], 100), clean_(a[4], 300), Number(a[5]) || 0, pts,
                    pts === '' ? '' : (pts === 2 ? 1 : 0), a[7] ? 'yes' : '', code]);
        String(a[4] || '').split(' / ').filter(w => w && w !== '✗').forEach(w =>
          wRows.push([now, name, color, activity, clean_(a[0], 80), clean_(a[2] || a[1], 200), clean_(w, 100)]));
      });
      ans.getRange(ans.getLastRow() + 1, 1, aRows.length, ANS_HEADERS.length).setValues(aRows);
      if (wRows.length) wrong.getRange(wrong.getLastRow() + 1, 1, wRows.length, WRONG_HEADERS.length).setValues(wRows);
      setupViews_(ss);
    }
    return out_('ok');
  } catch (err) {
    return out_('error: ' + err);
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out_('Chem Activity Results receiver (v2) is running.'); }

function out_(msg) { return ContentService.createTextOutput(msg); }
function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n || 500); }
function plain_(v, n) { return String(v == null ? '' : v).slice(0, n || 100); }
function tabName_(activity) { return activity.replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 90); }

function tab_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (sh) {
    // Older tabs: add any new header cells at the end (never moves existing columns).
    const have = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
    if (have.length < headers.length || have[headers.length - 1] === '') {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      if (name !== ANS_TAB && name !== WRONG_TAB) {
        sh.getRange('P2:P').setNumberFormat('0%');
        sh.getRange('Q2:Q').setWrap(true).setVerticalAlignment('top');
        sh.setColumnWidth(17, 360);
      }
    }
    return sh;
  }
  sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#14213d').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('A2:A').setNumberFormat('m/d/yy h:mm am/pm');
  if (headers === HEADERS) {
    sh.getRange('G2:G').setNumberFormat('0%');
    sh.getRange('P2:P').setNumberFormat('0%');
    sh.getRange('H2:Q').setWrap(true).setVerticalAlignment('top');
    sh.setColumnWidth(17, 360);
  } else {
    sh.getRange('E2:I').setWrap(true).setVerticalAlignment('top');
    sh.setColumnWidth(7, 320);
  }
  return sh;
}

/** Builds the two live views (only once; safe to run again). Also runs from the menu. */
function setupViews_(ss) {
  ss = ss || SpreadsheetApp.getActive();
  tab_(ss, ANS_TAB, ANS_HEADERS); tab_(ss, WRONG_TAB, WRONG_HEADERS);
  const colors = SpreadsheetApp.newDataValidation().requireValueInList(['All','Red','Orange','Green','Blue','Purple'], true).build();
  const A = "'" + ANS_TAB + "'", W = "'" + WRONG_TAB + "'";

  if (!ss.getSheetByName(REPORT_TAB)) {
    const r = ss.insertSheet(REPORT_TAB);
    r.getRange('A1').setValue('📊 Struggle Report: questions with the lowest first-try % are at the top').setFontWeight('bold').setFontSize(14);
    r.getRange('A2:A3').setValues([['Activity ▶'], ['Class color ▶']]).setFontWeight('bold');
    r.getRange('B2').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(r.getRange('Z2:Z'), true).build());
    r.getRange('B3').setValue('All').setDataValidation(colors);
    r.getRange('B2:B3').setBackground('#fff3b0');
    r.getRange('Z1').setValue('activities');
    r.getRange('Z2').setFormula('=SORT(UNIQUE(FILTER(' + A + '!D2:D,' + A + '!D2:D<>"")))');
    r.hideColumns(26);
    const where = '"D="""&$B$2&""""&IF(OR($B$3="",$B$3="All"),""," and C=\'"&$B$3&"\'")';
    r.getRange('A5').setFormula('=IF($B$2="","Pick an activity in B2.",IFERROR(QUERY(' + A + '!A2:N,"select E,G,H,count(L),avg(L),avg(J) where "&' + where +
      '&" and L is not null group by E,G,H order by avg(L) asc label E \'Stage\', G \'Question\', H \'Correct answer\', count(L) \'Students\', avg(L) \'Right 1st try\', avg(J) \'Avg tries\'",0),"No answers yet."))');
    r.getRange('H4').setValue('By stage').setFontWeight('bold');
    r.getRange('H5').setFormula('=IF($B$2="","",IFERROR(QUERY(' + A + '!A2:N,"select E,avg(L),count(L) where "&' + where +
      '&" and L is not null group by E label E \'Stage\', avg(L) \'Right 1st try\', count(L) \'Answers\'",0),""))');
    r.getRange('L4').setValue('Most common wrong answers').setFontWeight('bold');
    r.getRange('L5').setFormula('=IF($B$2="","",IFERROR(QUERY(' + W + '!A2:G,"select F,G,count(G) where "&' + where +
      '&" group by F,G order by count(G) desc limit 40 label F \'Question\', G \'Wrong answer picked\', count(G) \'Times\'",0),"No wrong answers yet."))');
    r.getRange('E6:E').setNumberFormat('0%'); r.getRange('F6:F').setNumberFormat('0.0'); r.getRange('I6:I').setNumberFormat('0%');
    r.setColumnWidth(1, 150); r.setColumnWidth(2, 380); r.setColumnWidth(3, 170); r.setColumnWidth(8, 150);
    r.setColumnWidth(12, 340); r.setColumnWidth(13, 180);
    r.getRange('B6:B').setWrap(true); r.getRange('L6:L').setWrap(true);
    r.getRange('P4').setValue('Each student: score split into 1st-try and 2nd-try points').setFontWeight('bold');
    r.getRange('P5').setFormula('=IF($B$2="","",IFERROR(QUERY(' + "'" + MAIN_TAB + "'" + '!A2:Q,"select B,C,E,F,M,N,O,P where "&' + where +
      '&" and M is not null order by P desc label B \'Student\', C \'Color\', E \'Score\', F \'Max\', M \'1st-try pts\', N \'2nd-try pts\', O \'2nd-try pts on 2-choice\', P \'1st-try %\'",0),"No v2 results yet."))');
    r.getRange('W6:W').setNumberFormat('0%');
    r.setColumnWidth(16, 120);
    const red = SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.5).setBackground('#ffc9c9').setRanges([r.getRange('E6:E'), r.getRange('I6:I'), r.getRange('W6:W')]).build();
    const yel = SpreadsheetApp.newConditionalFormatRule().whenNumberBetween(0.5, 0.7499).setBackground('#fff3b0').setRanges([r.getRange('E6:E'), r.getRange('I6:I'), r.getRange('W6:W')]).build();
    const grn = SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.75).setBackground('#d3f9d8').setRanges([r.getRange('E6:E'), r.getRange('I6:I'), r.getRange('W6:W')]).build();
    r.setConditionalFormatRules([red, yel, grn]);
    r.setFrozenRows(5);
  }

  if (!ss.getSheetByName(STUDENT_TAB)) {
    const s = ss.insertSheet(STUDENT_TAB);
    s.getRange('A1').setValue('🧑‍🎓 Student View: every question one student answered, missed ones first').setFontWeight('bold').setFontSize(14);
    s.getRange('A2:A4').setValues([['Activity ▶'], ['Student ▶'], ['Class color ▶']]).setFontWeight('bold');
    s.getRange('B2').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(s.getRange('Y2:Y'), true).build());
    s.getRange('B3').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(s.getRange('Z2:Z'), true).build());
    s.getRange('B4').setValue('All').setDataValidation(colors);
    s.getRange('B2:B4').setBackground('#fff3b0');
    s.getRange('Y1:Z1').setValues([['activities', 'students']]);
    s.getRange('Y2').setFormula('=SORT(UNIQUE(FILTER(' + A + '!D2:D,' + A + '!D2:D<>"")))');
    s.getRange('Z2').setFormula('=IFERROR(SORT(UNIQUE(FILTER(' + A + '!B2:B,' + A + '!D2:D=$B$2,IF(OR($B$4="",$B$4="All"),TRUE,' + A + '!C2:C=$B$4)))),"")');
    s.hideColumns(25, 2);
    s.getRange('A6').setFormula('=IF(OR($B$2="",$B$3=""),"Pick an activity and a student.",IFERROR(QUERY(' + A + '!A2:N,"select A,E,G,H,I,J,K where D="""&$B$2&""" and B="""&$B$3&""""&IF(OR($B$4="",$B$4="All"),""," and C=\'"&$B$4&"\'")&" order by A desc, K asc label A \'Finished\', E \'Stage\', G \'Question\', H \'Correct answer\', I \'Wrong answers tried\', J \'Tries\', K \'Points\'",0),"No answers yet."))');
    s.getRange('A7:A').setNumberFormat('m/d h:mm am/pm');
    s.setColumnWidth(1, 120); s.setColumnWidth(2, 150); s.setColumnWidth(3, 380); s.setColumnWidth(4, 170); s.setColumnWidth(5, 220);
    s.getRange('C7:E').setWrap(true);
    const miss = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER($G7),$G7<2)').setBackground('#ffe3e3').setRanges([s.getRange('A7:G')]).build();
    s.setConditionalFormatRules([miss]);
    s.setFrozenRows(6);
  }
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('📊 Chem Results')
    .addItem('Set up Struggle Report + Student View', 'setupViews')
    .addToUi();
}
function setupViews() { setupViews_(SpreadsheetApp.getActive()); }

/** Optional: run once from the editor to add a test submission (delete its rows afterward). */
function testRow() {
  doPost({ postData: { contents: JSON.stringify({
    v: 2, name: 'Test', color: 'Blue', activity: 'TEST activity', score: 7, max: 12,
    parts: 'Stage A 3/4 · Stage B 4/8', code: 'TES-12AB-3407-C12E',
    strong: '', mid: 'Stage A', weak: 'Stage B',
    answers: [
      ['Stage A', 'Summarize it', 'A cation has a ___ charge.', 'positive', 'negative', 2, 0, '2-choice'],
      ['Stage A', 'Quick check', 'Which particle never changes?', 'Protons', '', 1, 2, ''],
      ['Stage B', 'Review 1', 'Chlorine gains 1 electron. Charge?', '-1', '+17 / +1', 3, 0, ''],
      ['Stage B', 'Review 2', 'Mg lost 2 electrons. Symbol?', 'Mg+2', 'Mg-2', 2, 1, '']
    ] }) } });
}
