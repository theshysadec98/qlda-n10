package vn.nhom10.smartevent.analytics.rule;

import vn.nhom10.smartevent.common.persistence.CodedEnum;

/** Overall sentiment of a feedback topic (FE {@code 'pos' | 'neg'}). */
public enum Sentiment implements CodedEnum {
    /** Code {@code "pos"}: at least as many praises as complaints. */
    POS("pos"),
    /** Code {@code "neg"}: more complaints than praises. */
    NEG("neg");

    private final String code;

    Sentiment(String code) {
        this.code = code;
    }

    @Override
    public String code() {
        return code;
    }
}
