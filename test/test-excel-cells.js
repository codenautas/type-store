"use strict";

var bestGlobals = require('best-globals');
var changing = bestGlobals.changing;
var discrepances = require('discrepances');
var assert = require('assert');
var TypeStore = require("../type-store.js");

var ADDRESS = 'Hoja1!B2';

function toYmd(date){
    return date.toYmd();
}

function toPlainString(value){
    return value.toPlainString();
}

function toYmdHmsM(datetime){
    return datetime.toYmdHmsM();
}

function compareTexts(a, b){
    return a.localeCompare(b);
}

function typeAndText(value){
    return [typeof value, String(value)];
}

// cell is what xlsx-now gives for a cell read with datesAs:'serial' and the fields v and w
// opts: {typeName, cell, expected, show?, warning?} for a cell that has a value
//    or {typeName, cell, error, message?} for a cell that has none
// warning and error are the code of the only finding the cell gives; without them the cell must give none
// message is what the case of the error must say, for the errors that have no code of their own
function testXlsxNowCell(opts){
    return function(){
        var typer = TypeStore.typerFrom({typeName:opts.typeName});
        var findings = {};
        var obtained = typer.fromXlsxNowCell(opts.cell, findings, ADDRESS);
        var code = opts.warning || opts.error;
        discrepances.showAndThrow(Object.keys(findings), code?[code]:[]);
        discrepances.showAndThrow(TypeStore.findingsHaveErrors(findings), !!opts.error);
        if(opts.error){
            discrepances.showAndThrow(obtained, null);
        }else{
            discrepances.showAndThrow(opts.show?opts.show(obtained):obtained, opts.expected);
        }
        if(code){
            var finding = findings[code];
            discrepances.showAndThrow(finding.count, 1);
            assert.strictEqual(finding.cases[0].cell, opts.cell);
            discrepances.showAndThrow(finding.cases[0].address, ADDRESS);
            if(opts.message){
                assert.match(finding.cases[0].message, opts.message);
            }else{
                assert.ok(!('message' in finding.cases[0]));
            }
        }
    };
}

// opts: {typeName, cell, throws}: what the cell throws when nobody collects the findings
function testXlsxNowCellWithoutFindings(opts){
    return function(){
        var typer = TypeStore.typerFrom({typeName:opts.typeName});
        assert.throws(function(){
            typer.fromXlsxNowCell(opts.cell);
        }, opts.throws);
    };
}

// opts: {typeName, cell, expected, show?} or {typeName, cell, expectedError}
function testExcelCell(opts){
    return function(){
        var typer = TypeStore.typerFrom({typeName:opts.typeName});
        if(opts.expectedError){
            assert.throws(function(){
                typer.fromExcelCell(opts.cell);
            }, opts.expectedError);
        }else{
            var obtained = typer.fromExcelCell(opts.cell);
            discrepances.showAndThrow(opts.show?opts.show(obtained):obtained, opts.expected);
        }
    };
}

describe("cells of a sheet", function(){
    var previousLocale;
    var previousMessages;
    before(function(){
        previousLocale = TypeStore.locale;
        previousMessages = TypeStore.messages;
        TypeStore.locale = changing({},TypeStore.i18n.locale.es);
        TypeStore.messages = changing({},TypeStore.i18n.messages.es);
    });
    after(function(){
        TypeStore.locale = previousLocale;
        TypeStore.messages = previousMessages;
    });
    describe("fromExcelCell", function(){
        describe("text", function(){
            it('takes the text', testExcelCell({typeName:'text', cell:{v:'hola', w:'hola', t:'s'}, expected:'hola'}));
            it('takes what a number shows', testExcelCell({typeName:'text', cell:{v:12.5, w:'12,50', t:'n'}, expected:'12,50'}));
            it('takes an empty text', testExcelCell({typeName:'text', cell:{v:'', w:'', t:'s'}, expected:''}));
            it('takes a cell without text as undefined', testExcelCell({typeName:'text', cell:{v:null, w:undefined, t:'s'}, expected:undefined}));
        });
        describe("boolean", function(){
            it('takes a text that starts with n as false', testExcelCell({typeName:'boolean', cell:{v:'No', w:'No', t:'s'}, expected:false}));
            it('takes a text that starts with s as true', testExcelCell({typeName:'boolean', cell:{v:'Sí', w:'Sí', t:'s'}, expected:true}));
            it('takes any other text as true', testExcelCell({typeName:'boolean', cell:{v:'x', w:'x', t:'s'}, expected:true}));
            it('takes the text 0 as false', testExcelCell({typeName:'boolean', cell:{v:'0', w:'0', t:'s'}, expected:false}));
            it('takes the number 2 as false', testExcelCell({typeName:'boolean', cell:{v:2, w:'2', t:'n'}, expected:false}));
            it('takes the number 1 as true', testExcelCell({typeName:'boolean', cell:{v:1, w:'1', t:'n'}, expected:true}));
            it('takes a true cell by what it shows', testExcelCell({typeName:'boolean', cell:{v:true, w:'TRUE', t:'b'}, expected:true}));
            it('takes a false cell by what it shows', testExcelCell({typeName:'boolean', cell:{v:false, w:'FALSE', t:'b'}, expected:false}));
            it('takes a text that starts with 2 as false', testExcelCell({typeName:'boolean', cell:{v:'2024-01-15', w:'2024-01-15', t:'s'}, expected:false}));
            it('takes an empty text as null', testExcelCell({typeName:'boolean', cell:{v:'', w:'', t:'s'}, expected:null}));
            it('takes a blank text as null', testExcelCell({typeName:'boolean', cell:{v:' ', w:' ', t:'s'}, expected:null}));
        });
        describe("integer", function(){
            it('takes what the number shows', testExcelCell({typeName:'integer', cell:{v:1234, w:'1234', t:'n'}, expected:1234}));
            it('rejects a number shown with thousands separator', testExcelCell({typeName:'integer', cell:{v:1234, w:'1,234', t:'n'}, expectedError:/invalid integer/}));
            it('takes a text with spaces around', testExcelCell({typeName:'integer', cell:{v:' 42 ', w:' 42 ', t:'s'}, expected:42}));
            it('rejects a number with decimals', testExcelCell({typeName:'integer', cell:{v:1.5, w:'1.5', t:'n'}, expectedError:/invalid integer/}));
            it('rejects a number out of range', testExcelCell({typeName:'integer', cell:{v:3000000000, w:'3000000000', t:'n'}, expectedError:/value out of range/}));
            it('takes an empty text as null', testExcelCell({typeName:'integer', cell:{v:'', w:'', t:'s'}, expected:null}));
            it('rejects a text that is not a number', testExcelCell({typeName:'integer', cell:{v:'abc', w:'abc', t:'s'}, expectedError:/invalid integer/}));
        });
        describe("bigint", function(){
            it('takes the maximum as a Big', testExcelCell({typeName:'bigint', cell:{v:'9223372036854775807', w:'9223372036854775807', t:'s'}, expected:['object', '9223372036854775807'], show:typeAndText}));
            it('rejects a number out of range', testExcelCell({typeName:'bigint', cell:{v:'123456789012345678901', w:'123456789012345678901', t:'s'}, expectedError:/value out of range/}));
            it('takes a number', testExcelCell({typeName:'bigint', cell:{v:1234567890123, w:'1234567890123', t:'n'}, expected:1234567890123}));
        });
        describe("double", function(){
            it('takes a text with decimal comma', testExcelCell({typeName:'double', cell:{v:'1,5', w:'1,5', t:'s'}, expected:1.5}));
            it('takes what the number shows and not the number', testExcelCell({typeName:'double', cell:{v:0.125, w:'0.13', t:'n'}, expected:0.13}));
            it('takes a text that is not a number as NaN', testExcelCell({typeName:'double', cell:{v:'abc', w:'abc', t:'s'}, expected:'NaN', show:String}));
            it('takes a text with both separators as NaN', testExcelCell({typeName:'double', cell:{v:'1.234,5', w:'1.234,5', t:'s'}, expected:'NaN', show:String}));
            it('takes an empty text as 0', testExcelCell({typeName:'double', cell:{v:'', w:'', t:'s'}, expected:0}));
        });
        describe("decimal", function(){
            it('takes a number as a Big', testExcelCell({typeName:'decimal', cell:{v:12.5, w:'12,50', t:'n'}, expected:['object', '12.5'], show:typeAndText}));
            it('takes a big number as a Big', testExcelCell({typeName:'decimal', cell:{v:123456789012, w:'123456789012', t:'n'}, expected:['object', '123456789012'], show:typeAndText}));
            it('takes a text changing its decimal comma', testExcelCell({typeName:'decimal', cell:{v:'12,5', w:'12,5', t:'s'}, expected:['string', '12.5'], show:typeAndText}));
            it('changes every comma of a text', testExcelCell({typeName:'decimal', cell:{v:'1.234,5', w:'1.234,5', t:'s'}, expected:['string', '1.234.5'], show:typeAndText}));
            it('takes a text that is not a number as it is', testExcelCell({typeName:'decimal', cell:{v:'abc', w:'abc', t:'s'}, expected:['string', 'abc'], show:typeAndText}));
            it('takes an empty cell as null', testExcelCell({typeName:'decimal', cell:{v:null, w:'', t:'s'}, expected:null}));
        });
        describe("date", function(){
            it('takes the serial', testExcelCell({typeName:'date', cell:{v:45306, w:'15/01/2024', t:'n'}, expected:'2024-01-15', show:toYmd}));
            it('takes the serial 1 as the first day', testExcelCell({typeName:'date', cell:{v:1, w:'', t:'n'}, expected:'1900-01-01', show:toYmd}));
            it('takes the serial 60, a day that never was, as the next day', testExcelCell({typeName:'date', cell:{v:60, w:'', t:'n'}, expected:'1900-03-01', show:toYmd}));
            it('takes the serial 61', testExcelCell({typeName:'date', cell:{v:61, w:'', t:'n'}, expected:'1900-03-01', show:toYmd}));
            it('takes an ISO text', testExcelCell({typeName:'date', cell:{v:'2026-12-23', w:'2026-12-23', t:'s'}, expected:'2026-12-23', show:toYmd}));
            it('takes a local text', testExcelCell({typeName:'date', cell:{v:'23/12/2026', w:'23/12/2026', t:'s'}, expected:'2026-12-23', show:toYmd}));
            it('rejects a local text in another order', testExcelCell({typeName:'date', cell:{v:'12/23/2026', w:'12/23/2026', t:'s'}, expectedError:/invalid date 12\/23\/2026/}));
            it('rejects a text that is not a date, telling it', testExcelCell({typeName:'date', cell:{v:'no es fecha', w:'no es fecha', t:'s'}, expectedError:/invalid date no es fecha/}));
            it('takes a text with a number as a serial', testExcelCell({typeName:'date', cell:{v:'45306', w:'45306', t:'s'}, expected:'2024-01-15', show:toYmd}));
            it('takes an empty cell as null', testExcelCell({typeName:'date', cell:{v:null, w:'', t:'s'}, expected:null}));
            it('takes an empty text as the serial 0', testExcelCell({typeName:'date', cell:{v:'', w:'', t:'s'}, expected:'1899-12-31', show:toYmd}));
        });
        describe("interval", function(){
            it('takes the number as days', testExcelCell({typeName:'interval', cell:{v:1.25, w:'30:00', t:'n'}, expected:'1D 6:00:00'}));
            it('takes a fraction of a day', testExcelCell({typeName:'interval', cell:{v:0.4375, w:'10:30', t:'n'}, expected:'10:30:00'}));
            it('takes an empty cell as null', testExcelCell({typeName:'interval', cell:{v:null, w:'', t:'s'}, expected:null}));
            it('does not read a text', testExcelCell({typeName:'interval', cell:{v:'1:30', w:'1:30', t:'s'}, expected:'NaN:NaN:NaN.NaN'}));
        });
        describe("timestamp", function(){
            it('takes an ISO text', testExcelCell({typeName:'timestamp', cell:{v:'2024-01-15 10:30:00', w:'2024-01-15 10:30:00', t:'s'}, expected:'2024-01-15 10:30:00.000', show:toYmdHmsM}));
            it('takes an ISO date as its midnight', testExcelCell({typeName:'timestamp', cell:{v:'2024-01-15', w:'2024-01-15', t:'s'}, expected:'2024-01-15 00:00:00.000', show:toYmdHmsM}));
            it('rejects what a serial shows when it is not ISO', testExcelCell({typeName:'timestamp', cell:{v:45306.4375, w:'15/01/2024 10:30', t:'n'}, expectedError:/invalid datetime/}));
            it('rejects an ISO text with T and milliseconds', testExcelCell({typeName:'timestamp', cell:{v:'2024-01-15T10:30:00.123', w:'2024-01-15T10:30:00.123', t:'s'}, expectedError:/invalid datetime/}));
        });
        describe("time", function(){
            it('takes hours and minutes', testExcelCell({typeName:'time', cell:{v:'10:30', w:'10:30', t:'s'}, expected:'10:30'}));
            it('takes hours, minutes and seconds', testExcelCell({typeName:'time', cell:{v:'9:05:07', w:'9:05:07', t:'s'}, expected:'9:05:07'}));
            it('takes what a serial shows', testExcelCell({typeName:'time', cell:{v:0.4375, w:'10:30:00', t:'n'}, expected:'10:30'}));
            it('rejects milliseconds', testExcelCell({typeName:'time', cell:{v:'10:30:00.123', w:'10:30:00.123', t:'s'}, expectedError:/NOT time/}));
        });
        describe("jsonb", function(){
            it('takes a JSON text', testExcelCell({typeName:'jsonb', cell:{v:'{"a":1}', w:'{"a":1}', t:'s'}, expected:{a:1}}));
            it('rejects a text that is not JSON', testExcelCell({typeName:'jsonb', cell:{v:'{a', w:'{a', t:'s'}, expectedError:SyntaxError}));
        });
    });
    describe("fromXlsxNowCell", function(){
        describe("text", function(){
            it('takes the text', testXlsxNowCell({typeName:'text', cell:{v:'hola', w:'hola'}, expected:'hola'}));
            it('takes what a number shows', testXlsxNowCell({typeName:'text', cell:{v:12.5, w:'12,50'}, expected:'12,50', warning:'text-from-number'}));
            it('takes what a boolean shows', testXlsxNowCell({typeName:'text', cell:{v:true, w:'VERDADERO'}, expected:'VERDADERO', warning:'text-from-boolean'}));
        });
        describe("integer", function(){
            it('takes the number and not what it shows', testXlsxNowCell({typeName:'integer', cell:{v:1234, w:'1,234'}, expected:1234}));
            it('reads a text', testXlsxNowCell({typeName:'integer', cell:{v:'1234', w:'1234'}, expected:1234, warning:'number-from-text'}));
            it('rejects a number with decimals', testXlsxNowCell({typeName:'integer', cell:{v:1.5, w:'1.5'}, error:'number-invalid', message:/invalid integer/}));
            it('rejects a text that is not an integer', testXlsxNowCell({typeName:'integer', cell:{v:'abc', w:'abc'}, error:'number-invalid', message:/invalid integer/}));
            it('rejects a number out of range', testXlsxNowCell({typeName:'integer', cell:{v:3000000000, w:'3000000000'}, error:'number-invalid', message:/out of range/}));
            it('takes a blank text as null', testXlsxNowCell({typeName:'integer', cell:{v:' ', w:' '}, expected:null}));
            it('throws when nobody collects the findings', testXlsxNowCellWithoutFindings({typeName:'integer', cell:{v:'abc', w:'abc'}, throws:/invalid integer/}));
        });
        describe("bigint", function(){
            it('takes the number', testXlsxNowCell({typeName:'bigint', cell:{v:1234567890123, w:'1.234.567.890.123'}, expected:1234567890123}));
        });
        describe("double", function(){
            it('takes the number and not what it shows', testXlsxNowCell({typeName:'double', cell:{v:0.125, w:'0.13'}, expected:0.125}));
            it('reads a text with decimal comma', testXlsxNowCell({typeName:'double', cell:{v:'1,5', w:'1,5'}, expected:1.5, warning:'number-from-text-with-comma'}));
            it('reads a text with decimal dot', testXlsxNowCell({typeName:'double', cell:{v:'1.5', w:'1.5'}, expected:1.5, warning:'number-from-text-with-dot'}));
            it('does not understand a text with both separators', testXlsxNowCell({typeName:'double', cell:{v:'1.234,5', w:'1.234,5'}, error:'number-not-understood'}));
            it('throws when nobody collects the findings', testXlsxNowCellWithoutFindings({typeName:'double', cell:{v:'1.234,5', w:'1.234,5'}, throws:/el texto no es un número: 1\.234,5/}));
        });
        describe("decimal", function(){
            it('takes the number', testXlsxNowCell({typeName:'decimal', cell:{v:12.5, w:'12,50'}, expected:'12.5', show:String}));
            it('changes the decimal comma of a text', testXlsxNowCell({typeName:'decimal', cell:{v:'12,5', w:'12,5'}, expected:'12.5', warning:'number-from-text-with-comma'}));
            it('takes a text with decimal dot', testXlsxNowCell({typeName:'decimal', cell:{v:'12.5', w:'12.5'}, expected:'12.5', warning:'number-from-text-with-dot'}));
            it('takes a text with digits', testXlsxNowCell({typeName:'decimal', cell:{v:'12', w:'12'}, expected:'12', warning:'number-from-text'}));
            it('does not understand a text that is not a number', testXlsxNowCell({typeName:'decimal', cell:{v:'abc', w:'abc'}, error:'number-not-understood'}));
            it('takes an empty cell as null', testXlsxNowCell({typeName:'decimal', cell:{v:null, w:''}, expected:null}));
        });
        describe("boolean", function(){
            it('takes true', testXlsxNowCell({typeName:'boolean', cell:{v:true, w:'VERDADERO'}, expected:true}));
            it('takes false', testXlsxNowCell({typeName:'boolean', cell:{v:false, w:'FALSO'}, expected:false}));
            it('reads a text of the list of false', testXlsxNowCell({typeName:'boolean', cell:{v:'No', w:'No'}, expected:false, warning:'boolean-false-from-text'}));
            it('reads a text of the list of true', testXlsxNowCell({typeName:'boolean', cell:{v:'Sí', w:'Sí'}, expected:true, warning:'boolean-true-from-text'}));
            it('reads a text without its spaces and in any case', testXlsxNowCell({typeName:'boolean', cell:{v:' YES ', w:' YES '}, expected:true, warning:'boolean-true-from-text'}));
            it('reads a text in another alphabet', testXlsxNowCell({typeName:'boolean', cell:{v:'Нет', w:'Нет'}, expected:false, warning:'boolean-false-from-text'}));
            it('reads the number 0 as false', testXlsxNowCell({typeName:'boolean', cell:{v:0, w:'0'}, expected:false, warning:'boolean-false-from-text'}));
            it('reads the number 2 as false', testXlsxNowCell({typeName:'boolean', cell:{v:2, w:'2'}, expected:false, warning:'boolean-false-from-text'}));
            it('reads the number 1 as true', testXlsxNowCell({typeName:'boolean', cell:{v:1, w:'1'}, expected:true, warning:'boolean-true-from-text'}));
            it('does not understand a text out of the lists', testXlsxNowCell({typeName:'boolean', cell:{v:'tal vez', w:'tal vez'}, error:'boolean-not-understood'}));
            it('takes a blank text as null', testXlsxNowCell({typeName:'boolean', cell:{v:' ', w:' '}, expected:null}));
            it('throws when nobody collects the findings', testXlsxNowCellWithoutFindings({typeName:'boolean', cell:{v:'tal vez', w:'tal vez'}, throws:/estos valores no son conocidos: tal vez/}));
            it('collects the different texts of each code', function(){
                var typer = TypeStore.typerFrom({typeName:'boolean'});
                var findings = {};
                ['Sí', 'si', 'No', 'Sí', 'NO', ' No ', 'x', '0', 'tal vez', 'x'].forEach(function(text, i){
                    typer.fromXlsxNowCell({v:text, w:text}, findings, 'Hoja1!B'+(i+2));
                });
                discrepances.showAndThrow(findings, {
                    'boolean-true-from-text':{count:3, cases:[{cell:{v:'Sí', w:'Sí'}, address:'Hoja1!B2'}], values:['Sí', 'si']},
                    'boolean-false-from-text':{count:4, cases:[{cell:{v:'No', w:'No'}, address:'Hoja1!B4'}], values:['No', 'NO', '0']},
                    'boolean-not-understood':{count:3, cases:[{cell:{v:'x', w:'x'}, address:'Hoja1!B8'}], values:['x', 'tal vez']}
                });
                discrepances.showAndThrow(TypeStore.findingsHaveErrors(findings), true);
            });
            it('keeps a maximum of different texts', function(){
                var typer = TypeStore.typerFrom({typeName:'boolean'});
                var findings = {};
                for(var i=0; i<TypeStore.options.maxFindingValues+5; i++){
                    typer.fromXlsxNowCell({v:'texto '+i, w:'texto '+i}, findings, 'Hoja1!B'+(i+2));
                }
                discrepances.showAndThrow(findings['boolean-not-understood'].count, TypeStore.options.maxFindingValues+5);
                discrepances.showAndThrow(findings['boolean-not-understood'].values.length, TypeStore.options.maxFindingValues);
            });
        });
        describe("date", function(){
            it('takes the serial', testXlsxNowCell({typeName:'date', cell:{v:45306, w:'15/01/2024'}, expected:'2024-01-15', show:toYmd}));
            it('reads an ISO text', testXlsxNowCell({typeName:'date', cell:{v:'2026-12-23', w:'2026-12-23'}, expected:'2026-12-23', show:toYmd, warning:'date-from-iso-text'}));
            it('reads a local text', testXlsxNowCell({typeName:'date', cell:{v:'23/12/2026', w:'23/12/2026'}, expected:'2026-12-23', show:toYmd, warning:'date-from-dmy-text'}));
            it('reads a text with a number as a serial', testXlsxNowCell({typeName:'date', cell:{v:'45306', w:'45306'}, expected:'2024-01-15', show:toYmd, warning:'date-from-text-with-serial'}));
            it('rejects a text that is not a date', testXlsxNowCell({typeName:'date', cell:{v:'no es fecha', w:'no es fecha'}, error:'date-invalid', message:/no es fecha/}));
            it('rejects a local text in another order', testXlsxNowCell({typeName:'date', cell:{v:'12/23/2026', w:'12/23/2026'}, error:'date-invalid', message:/12\/23\/2026/}));
            it('takes an empty cell as null', testXlsxNowCell({typeName:'date', cell:{v:null, w:''}, expected:null}));
            it('throws when nobody collects the findings', testXlsxNowCellWithoutFindings({typeName:'date', cell:{v:'no es fecha', w:'no es fecha'}, throws:/no es fecha/}));
        });
        describe("date with the locale en", function(){
            var localeEs;
            before(function(){
                localeEs = TypeStore.locale;
                TypeStore.locale = changing({},TypeStore.i18n.locale.en);
            });
            after(function(){
                TypeStore.locale = localeEs;
            });
            it('reads a local text', testXlsxNowCell({typeName:'date', cell:{v:'12/23/2026', w:'12/23/2026'}, expected:'2026-12-23', show:toYmd, warning:'date-from-mdy-text'}));
        });
        describe("interval", function(){
            it('takes the number as days', testXlsxNowCell({typeName:'interval', cell:{v:1.25, w:'30:00'}, expected:'1D 6:00:00'}));
            it('reads a text', testXlsxNowCell({typeName:'interval', cell:{v:'1:30', w:'1:30'}, expected:'1:30:00', show:toPlainString, warning:'interval-from-text'}));
            it('rejects a text with a number without its unit', testXlsxNowCell({typeName:'interval', cell:{v:'4', w:'4'}, error:'interval-invalid', message:/NOT timeInterval/}));
        });
        describe("timestamp", function(){
            it('takes the serial', testXlsxNowCell({typeName:'timestamp', cell:{v:45306.4375, w:'15/01/2024 10:30'}, expected:'2024-01-15 10:30:00.000', show:toYmdHmsM}));
            it('takes a serial that is not an exact fraction', testXlsxNowCell({typeName:'timestamp', cell:{v:45306+(10*3600+20*60)/86400, w:'15/01/2024 10:20'}, expected:'2024-01-15 10:20:00.000', show:toYmdHmsM}));
            it('takes the milliseconds of a serial', testXlsxNowCell({typeName:'timestamp', cell:{v:45306+(10*3600+20*60+5.25)/86400, w:'15/01/2024 10:20:05'}, expected:'2024-01-15 10:20:05.250', show:toYmdHmsM}));
            it('takes a serial without time', testXlsxNowCell({typeName:'timestamp', cell:{v:45306, w:'15/01/2024'}, expected:'2024-01-15 00:00:00.000', show:toYmdHmsM}));
            it('reads a text', testXlsxNowCell({typeName:'timestamp', cell:{v:'2024-01-15 10:30:00', w:'2024-01-15 10:30:00'}, expected:'2024-01-15 10:30:00.000', show:toYmdHmsM, warning:'timestamp-from-text'}));
            it('rejects a text that is not ISO', testXlsxNowCell({typeName:'timestamp', cell:{v:'15/01/2024 10:30', w:'15/01/2024 10:30'}, error:'timestamp-invalid', message:/invalid datetime/}));
        });
        describe("time", function(){
            it('takes the serial', testXlsxNowCell({typeName:'time', cell:{v:0.4375, w:'10:30'}, expected:'10:30'}));
            it('takes the seconds of a serial', testXlsxNowCell({typeName:'time', cell:{v:(9*3600+5*60+7)/86400, w:'9:05:07'}, expected:'9:05:07'}));
            it('takes only the time of a date with its time', testXlsxNowCell({typeName:'time', cell:{v:45306.4375, w:'15/01/2024 10:30'}, expected:'10:30', warning:'time-from-date-with-time'}));
            it('rejects a serial with milliseconds', testXlsxNowCell({typeName:'time', cell:{v:(10*3600+30*60+0.123)/86400, w:'10:30:00'}, error:'time-invalid', message:/NOT time/}));
            it('reads a text', testXlsxNowCell({typeName:'time', cell:{v:'10:30', w:'10:30'}, expected:'10:30', warning:'time-from-text'}));
        });
        describe("findings", function(){
            it('are not collected when nobody asks for them', function(){
                var typer = TypeStore.typerFrom({typeName:'date'});
                discrepances.showAndThrow(typer.fromXlsxNowCell({v:'2026-12-23', w:'2026-12-23'}).toYmd(), '2026-12-23');
            });
            it('count every case and keep the first ones', function(){
                var typer = TypeStore.typerFrom({typeName:'date'});
                var findings = {};
                var first = {v:'2026-12-23', w:'2026-12-23'};
                typer.fromXlsxNowCell(first, findings, 'Hoja1!B2');
                typer.fromXlsxNowCell({v:'2026-12-24', w:'2026-12-24'}, findings, 'Hoja1!B3');
                typer.fromXlsxNowCell({v:'25/12/2026', w:'25/12/2026'}, findings, 'Hoja1!B4');
                discrepances.showAndThrow(findings, {
                    'date-from-iso-text':{count:2, cases:[{cell:first, address:'Hoja1!B2'}]},
                    'date-from-dmy-text':{count:1, cases:[{cell:{v:'25/12/2026', w:'25/12/2026'}, address:'Hoja1!B4'}]}
                });
                discrepances.showAndThrow(TypeStore.findingsHaveErrors(findings), false);
            });
            it('have a description of every code in every language', function(){
                var codes = Object.keys(TypeStore.findingDefs).sort(compareTexts);
                discrepances.showAndThrow(Object.keys(TypeStore.i18n.messages.es.findings).sort(compareTexts), codes);
                discrepances.showAndThrow(Object.keys(TypeStore.i18n.messages.en.findings).sort(compareTexts), codes);
            });
        });
    });
});
