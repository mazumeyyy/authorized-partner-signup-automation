// @ts-check
const path = require('path');

/*
 * Builds fresh test data for every run. The backend rejects an e-mail or a
 * mobile number that is already registered, so both are unique per run:
 * the e-mail comes from a new disposable inbox, the phone is random.
 */

const FIRST_NAMES = ['Aarav', 'Sita', 'Bibek', 'Anisha', 'Rohan', 'Pooja', 'Sujan', 'Nisha'];
const LAST_NAMES = ['Shrestha', 'Gurung', 'Thapa', 'Adhikari', 'Karki', 'Maharjan', 'Tamang', 'Rai'];

// Nepal mobile prefixes the site's phone validator accepts (10-digit numbers).
const NEPAL_MOBILE_PREFIXES = ['980', '981', '982', '984', '986'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const digits = (count) => Array.from({ length: count }, () => Math.floor(Math.random() * 10)).join('');

function randomNepalMobile() {
  return pick(NEPAL_MOBILE_PREFIXES) + digits(7);
}

/** At least 8 characters with upper case, lower case, a digit and a symbol. */
function strongPassword() {
  return `Qa@${digits(6)}Tap`;
}

const testDataDir = path.join(__dirname, '..', 'test-data');

/**
 * @param {string} email address of the disposable inbox that receives the OTP
 */
function buildSignupData(email) {
  const runId = Date.now().toString(36).slice(-6);
  const firstName = pick(FIRST_NAMES);
  const lastName = pick(LAST_NAMES);

  return {
    runId,
    account: {
      firstName,
      lastName,
      email,
      countryName: 'Nepal',
      dialCode: '+977',
      phone: randomNepalMobile(),
      password: strongPassword(),
    },
    agency: {
      name: `${lastName} Education Consultancy ${runId.toUpperCase()}`,
      role: 'Managing Director',
      email, // same disposable inbox: unique and able to receive mail
      website: `www.${lastName.toLowerCase()}-edu-${runId}.com`,
      address: 'Putalisadak, Kathmandu 44600, Nepal',
      regions: ['Nepal', 'Australia'],
    },
    experience: {
      years: '5 years',
      studentsPerYear: '120',
      focusArea: 'Undergraduate admissions to Australia and Canada',
      successRate: '92',
      services: ['Career Counseling', 'Admission Applications', 'Visa Processing'],
    },
    verification: {
      registrationNumber: `BRN-${digits(8)}`,
      preferredCountries: ['Australia', 'Canada'],
      institutionTypes: ['Universities', 'Colleges'],
      certification: 'ICEF Certified Education Agent',
      documents: [
        path.join(testDataDir, 'company_registration_certificate.pdf'),
        path.join(testDataDir, 'educational_certificate.pdf'),
      ],
    },
  };
}

module.exports = { buildSignupData, randomNepalMobile, strongPassword };
