const promptTextArray = [];

let lawFirmInput = 1;
let practiceInput = 2;
let paymentInput = 3;
let cityInput = 4;
let stateInput = 5;
let consultationInput = 6;
let phoneInput = 7;

promptTextArray.push(
  "Write an ad for a law firm to run on Google with the following description:\n###\nLaw Firm: Smith and Jones\nPractice Areas: Slip and Fall\nPayment: No Fees Until We Win\nCity or State: Redondo Beach\nConsultation: Free\n###\nGoogle Ad Description:Great Lawyers With Great Results. Contact Us Now For A Free Attorney Consultation! Our Slip & Fall Attorneys Are Aggressive Litigators And Skilled Negotiators. Free Legal Advice. Experience You Can Trust. Millions Won. We Can Come To You.\n###\nLaw Firm: " +
    lawFirmInput +
    "\nPractice Areas: " +
    practiceInput +
    "\nCity: " +
    cityInput +
    "\nConsultation: " +
    consultationInput +
    "\nNo Fees Until We Win: " +
    paymentInput +
    "\n###\nGoogle Ad Description:"
);

promptTextArray.push("2nd push");

const random = Math.floor(Math.random() * promptTextArray.length);

module.exports = promptTextArray[random];
